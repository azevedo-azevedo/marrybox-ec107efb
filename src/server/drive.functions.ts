import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { refreshGoogleAccessToken } from './google.server';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

async function driveFetch(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${DRIVE_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Drive ${path} failed: ${res.status} ${txt}`);
  }
  return res.json();
}

async function findFolder(
  token: string,
  name: string,
  parentId?: string,
): Promise<string | null> {
  const safeName = name.replace(/'/g, "\\'");
  const qParts = [
    `mimeType='${FOLDER_MIME}'`,
    `name='${safeName}'`,
    'trashed=false',
  ];
  if (parentId) qParts.push(`'${parentId}' in parents`);
  const q = encodeURIComponent(qParts.join(' and '));
  const data = await driveFetch(
    token,
    `/files?q=${q}&fields=files(id,name)&pageSize=1&spaces=drive`,
  );
  return data.files?.[0]?.id ?? null;
}

async function createFolder(
  token: string,
  name: string,
  parentId?: string,
): Promise<string> {
  const body: Record<string, unknown> = { name, mimeType: FOLDER_MIME };
  if (parentId) body.parents = [parentId];
  const data = await driveFetch(token, '/files?fields=id', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return data.id as string;
}

async function ensureFolder(
  token: string,
  name: string,
  parentId?: string,
): Promise<string> {
  const existing = await findFolder(token, name, parentId);
  if (existing) return existing;
  return createFolder(token, name, parentId);
}

export const provisionEventDriveFolders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ eventId: z.string().uuid() }).parse)
  .handler(async ({ data, context }) => {
    const { userId } = context;

    // Load the event (must belong to user)
    const { data: event, error: evErr } = await supabaseAdmin
      .from('events')
      .select('id, user_id, name, event_date, drive_folder_id, drive_photos_folder_id, drive_videos_folder_id')
      .eq('id', data.eventId)
      .maybeSingle();
    if (evErr) throw new Error(evErr.message);
    if (!event) throw new Error('Event not found');
    if (event.user_id !== userId) throw new Error('Forbidden');

    // Get a fresh Google access token for this user
    const { data: userRow, error: uErr } = await supabaseAdmin
      .from('users')
      .select('google_refresh_token')
      .eq('id', userId)
      .maybeSingle();
    if (uErr) throw new Error(uErr.message);
    if (!userRow?.google_refresh_token) {
      throw new Error('Google account not connected');
    }
    const refreshed = await refreshGoogleAccessToken(userRow.google_refresh_token);
    const token = refreshed.access_token;
    await supabaseAdmin
      .from('users')
      .update({ google_access_token: token })
      .eq('id', userId);

    // 1. Root "MarryBox"
    const rootId = await ensureFolder(token, 'MarryBox');

    // 2. Event subfolder "Name — DD.MM.YYYY"
    const dateLabel = event.event_date
      ? new Date(event.event_date).toLocaleDateString('pt-BR')
      : '';
    const eventFolderName = dateLabel
      ? `${event.name} — ${dateLabel}`
      : event.name;
    const eventFolderId = await ensureFolder(token, eventFolderName, rootId);

    // 3. Fotos & Videos
    const [photosId, videosId] = await Promise.all([
      ensureFolder(token, 'Fotos', eventFolderId),
      ensureFolder(token, 'Videos', eventFolderId),
    ]);

    // Persist IDs
    const { error: updErr } = await supabaseAdmin
      .from('events')
      .update({
        drive_folder_id: eventFolderId,
        drive_photos_folder_id: photosId,
        drive_videos_folder_id: videosId,
      })
      .eq('id', event.id);
    if (updErr) throw new Error(updErr.message);

    return {
      rootId,
      eventFolderId,
      photosFolderId: photosId,
      videosFolderId: videosId,
    };
  });

export const getGoogleAccessToken = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: userRow } = await supabaseAdmin
      .from('users')
      .select('google_refresh_token')
      .eq('id', userId)
      .maybeSingle();
    if (!userRow?.google_refresh_token) return { accessToken: null as string | null };
    const refreshed = await refreshGoogleAccessToken(userRow.google_refresh_token);
    return { accessToken: refreshed.access_token as string };
  });

export const deleteUpload = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ uploadId: z.string().uuid() }).parse)
  .handler(async ({ data, context }) => {
    const { userId } = context;

    // Fetch upload + verify ownership via event
    const { data: upload } = await supabaseAdmin
      .from('uploads')
      .select('id, drive_file_id, event_id')
      .eq('id', data.uploadId)
      .maybeSingle();
    if (!upload) throw new Error('Upload not found');

    const { data: event } = await supabaseAdmin
      .from('events')
      .select('user_id')
      .eq('id', upload.event_id)
      .maybeSingle();
    if (!event || event.user_id !== userId) throw new Error('Forbidden');

    // Trash the file in Google Drive (non-fatal if it fails)
    if (upload.drive_file_id) {
      try {
        const { data: userRow } = await supabaseAdmin
          .from('users')
          .select('google_refresh_token')
          .eq('id', userId)
          .maybeSingle();
        if (userRow?.google_refresh_token) {
          const refreshed = await refreshGoogleAccessToken(userRow.google_refresh_token);
          await fetch(`${DRIVE_API}/files/${upload.drive_file_id}`, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${refreshed.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ trashed: true }),
          });
        }
      } catch {
        // Drive trash failed — still delete from DB
      }
    }

    await supabaseAdmin.from('uploads').delete().eq('id', upload.id);
    return { ok: true };
  });

export const refreshEventThumbnails = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ eventId: z.string().uuid() }).parse)
  .handler(async ({ data, context }) => {
    const { userId } = context;

    const { data: pending } = await supabaseAdmin
      .from('uploads')
      .select('id, drive_file_id')
      .eq('event_id', data.eventId)
      .is('drive_thumbnail_url', null)
      .not('drive_file_id', 'is', null);

    if (!pending?.length) return { updated: 0 };

    const { data: userRow } = await supabaseAdmin
      .from('users')
      .select('google_refresh_token')
      .eq('id', userId)
      .maybeSingle();
    if (!userRow?.google_refresh_token) return { updated: 0 };

    const refreshed = await refreshGoogleAccessToken(userRow.google_refresh_token);
    const token = refreshed.access_token;

    let updated = 0;
    for (const upload of pending) {
      if (!upload.drive_file_id) continue;
      try {
        const res = await fetch(
          `${DRIVE_API}/files/${upload.drive_file_id}?fields=thumbnailLink`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!res.ok) continue;
        const file = await res.json();
        const thumbnailLink = (file.thumbnailLink as string | undefined) ?? null;
        if (thumbnailLink) {
          await supabaseAdmin
            .from('uploads')
            .update({ drive_thumbnail_url: thumbnailLink })
            .eq('id', upload.id);
          updated++;
        }
      } catch {
        // ignore per-item failures
      }
    }

    return { updated };
  });
