// Public edge function: handles guest uploads to the couple's Google Drive.
// Three actions (selected by Content-Type / `action` field):
//   1. multipart/form-data with `file` → server-side multipart upload to Drive
//   2. JSON { action: "init-resumable", ... } → returns Drive resumable upload URL
//   3. JSON { action: "complete", ... } → persists metadata after a resumable upload
//
// The Google access_token NEVER leaves this function. For resumable uploads the
// client receives a single-use Drive session URI that already authorizes the PUT.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID")!;
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET")!;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    throw new HttpError(401, "drive_token_invalid", `Token refresh failed: ${res.status}`);
  }
  const data = await res.json();
  return data.access_token as string;
}

type EventCtx = {
  eventId: string;
  ownerId: string;
  photosFolder: string | null;
  videosFolder: string | null;
  rootFolder: string | null;
  allowVideos: boolean;
  allowMessages: boolean;
};

// Custom error with HTTP status mapping
class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const MAX_FILE_BYTES = 500 * 1024 * 1024; // 500 MB hard ceiling

async function loadEvent(by: { slug?: string; eventId?: string }): Promise<EventCtx> {
  let query = admin
    .from("events")
    .select(
      "id, user_id, is_active, allow_videos, allow_messages, drive_folder_id, drive_photos_folder_id, drive_videos_folder_id",
    );
  if (by.eventId) query = query.eq("id", by.eventId);
  else if (by.slug) query = query.eq("slug", by.slug);
  else throw new HttpError(400, "missing_event", "Provide event_id or slug");

  const { data: event, error } = await query.maybeSingle();
  if (error) throw new HttpError(500, "db_error", error.message);
  if (!event) throw new HttpError(404, "event_not_found", "Event not found");
  if (!event.is_active) throw new HttpError(403, "event_inactive", "Event is not active");

  return {
    eventId: event.id,
    ownerId: event.user_id,
    photosFolder: event.drive_photos_folder_id,
    videosFolder: event.drive_videos_folder_id,
    rootFolder: event.drive_folder_id,
    allowVideos: event.allow_videos,
    allowMessages: event.allow_messages,
  };
}

async function getOwnerAccessToken(ownerId: string): Promise<string> {
  const { data, error } = await admin
    .from("users")
    .select("google_refresh_token")
    .eq("id", ownerId)
    .maybeSingle();
  if (error) throw new HttpError(500, "db_error", error.message);
  if (!data?.google_refresh_token) {
    throw new HttpError(412, "drive_not_connected", "Couple has not connected Google Drive yet");
  }
  return refreshAccessToken(data.google_refresh_token);
}

function pickFolder(ctx: EventCtx, mime: string): string {
  const isVideo = mime.startsWith("video/");
  if (isVideo && !ctx.allowVideos) {
    throw new HttpError(403, "videos_not_allowed", "Videos are not allowed for this event");
  }
  const target = (isVideo ? ctx.videosFolder : ctx.photosFolder) ?? ctx.rootFolder;
  if (!target) throw new HttpError(412, "no_drive_folder", "Drive folders are not provisioned for this event");
  return target;
}

type DriveUploadResult = { id: string; thumbnailLink?: string };

// Map Google Drive HTTP errors to friendly codes (quota, auth, size).
function mapDriveError(status: number, body: string): HttpError {
  const lower = body.toLowerCase();
  if (status === 401) return new HttpError(401, "drive_token_invalid", "Google access token rejected");
  if (status === 403 && (lower.includes("quota") || lower.includes("storagequota"))) {
    return new HttpError(507, "drive_quota_exceeded", "Google Drive storage quota exceeded");
  }
  if (status === 403 && lower.includes("ratelimit")) {
    return new HttpError(429, "drive_rate_limited", "Google Drive rate limit hit, retry shortly");
  }
  if (status === 413) return new HttpError(413, "file_too_large", "File too large for Drive");
  return new HttpError(502, "drive_error", `Drive responded ${status}: ${body.slice(0, 200)}`);
}

async function fetchThumbnail(token: string, fileId: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?fields=thumbnailLink`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    return (data.thumbnailLink as string | undefined) ?? null;
  } catch {
    return null;
  }
}

async function multipartUpload(
  token: string,
  folderId: string,
  filename: string,
  mime: string,
  bytes: Uint8Array,
): Promise<DriveUploadResult> {
  const boundary = "----marrybox" + crypto.randomUUID();
  const meta = JSON.stringify({ name: filename, parents: [folderId] });
  const enc = new TextEncoder();
  const head = enc.encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
      `--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,
  );
  const tail = enc.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0);
  body.set(bytes, head.length);
  body.set(tail, head.length + bytes.length);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,thumbnailLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!res.ok) {
    throw mapDriveError(res.status, await res.text());
  }
  const data = await res.json();
  return { id: data.id as string, thumbnailLink: data.thumbnailLink as string | undefined };
}

async function initResumable(
  token: string,
  folderId: string,
  filename: string,
  mime: string,
  size: number,
): Promise<string> {
  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mime,
        "X-Upload-Content-Length": String(size),
      },
      body: JSON.stringify({ name: filename, parents: [folderId] }),
    },
  );
  if (!res.ok) {
    throw mapDriveError(res.status, await res.text());
  }
  const location = res.headers.get("location");
  if (!location) throw new HttpError(502, "drive_error", "Drive did not return a resumable session URI");
  return location;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const ct = req.headers.get("content-type") ?? "";

    // ───── Multipart (small file) ─────
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const slug = (form.get("slug") as string | null) || undefined;
      const eventId = (form.get("event_id") as string | null) || undefined;
      const file = form.get("file") as File | null;
      if (!file) return json({ error: "Missing file" }, 400);
      if (!slug && !eventId) return json({ error: "Missing event_id or slug" }, 400);
      if (file.size > MAX_FILE_BYTES) {
        throw new HttpError(413, "file_too_large", `File exceeds ${MAX_FILE_BYTES} bytes`);
      }
      const uploaderName = (form.get("uploader_name") as string | null) ?? null;
      const message = (form.get("message") as string | null) ?? null;

      const ctx = await loadEvent({ slug, eventId });
      const token = await getOwnerAccessToken(ctx.ownerId);
      const folder = pickFolder(ctx, file.type || "application/octet-stream");

      const bytes = new Uint8Array(await file.arrayBuffer());
      const uploaded = await multipartUpload(
        token,
        folder,
        file.name,
        file.type || "application/octet-stream",
        bytes,
      );

      const fileType = (file.type || "").startsWith("video/") ? "video" : "photo";
      const { error: insErr } = await admin.from("uploads").insert({
        event_id: ctx.eventId,
        filename: file.name,
        drive_file_id: uploaded.id,
        drive_thumbnail_url: uploaded.thumbnailLink ?? null,
        file_type: fileType,
        file_size: file.size,
        uploader_name: uploaderName,
        message: ctx.allowMessages ? message : null,
      });
      if (insErr) throw new Error(insErr.message);

      const { count } = await admin
        .from("uploads")
        .select("id", { count: "exact", head: true })
        .eq("event_id", ctx.eventId);

      return json({
        ok: true,
        drive_file_id: uploaded.id,
        thumbnailLink: uploaded.thumbnailLink ?? null,
        count: count ?? null,
      });
    }

    // ───── JSON actions ─────
    const payload = await req.json();
    const action = payload.action as string;

    if (action === "init-resumable") {
      const { slug, event_id, filename, mimeType, size } = payload as {
        slug?: string;
        event_id?: string;
        filename: string;
        mimeType: string;
        size: number;
      };
      if (!filename || !mimeType || !size) return json({ error: "Missing fields" }, 400);
      if (size > MAX_FILE_BYTES) {
        throw new HttpError(413, "file_too_large", `File exceeds ${MAX_FILE_BYTES} bytes`);
      }
      const ctx = await loadEvent({ slug, eventId: event_id });
      const token = await getOwnerAccessToken(ctx.ownerId);
      const folder = pickFolder(ctx, mimeType);
      const uploadUrl = await initResumable(token, folder, filename, mimeType, size);
      return json({ ok: true, uploadUrl });
    }

    if (action === "complete") {
      const { slug, event_id, drive_file_id, filename, mimeType, size, uploader_name, message } =
        payload as {
          slug?: string;
          event_id?: string;
          drive_file_id: string;
          filename: string;
          mimeType: string;
          size: number;
          uploader_name?: string | null;
          message?: string | null;
        };
      if (!drive_file_id || !filename) return json({ error: "Missing fields" }, 400);
      const ctx = await loadEvent({ slug, eventId: event_id });
      const fileType = (mimeType || "").startsWith("video/") ? "video" : "photo";

      const token = await getOwnerAccessToken(ctx.ownerId);
      const thumbnailLink = await fetchThumbnail(token, drive_file_id);

      const { error: insErr } = await admin.from("uploads").insert({
        event_id: ctx.eventId,
        filename,
        drive_file_id,
        drive_thumbnail_url: thumbnailLink,
        file_type: fileType,
        file_size: size ?? null,
        uploader_name: uploader_name ?? null,
        message: ctx.allowMessages ? (message ?? null) : null,
      });
      if (insErr) throw new HttpError(500, "db_error", insErr.message);

      const { count } = await admin
        .from("uploads")
        .select("id", { count: "exact", head: true })
        .eq("event_id", ctx.eventId);

      return json({ ok: true, drive_file_id, thumbnailLink, count: count ?? null });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error("[drive-upload]", e);
    if (e instanceof HttpError) {
      return json({ error: e.message, code: e.code }, e.status);
    }
    return json({ error: (e as Error).message, code: "internal_error" }, 500);
  }
});
