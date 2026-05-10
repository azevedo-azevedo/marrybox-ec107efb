import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { provisionEventDriveFolders } from './drive.functions';

function slugify(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const createEvent = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      name: z.string().min(1).max(120),
      event_date: z.string().optional().nullable(),
      location: z.string().optional().nullable(),
      allow_videos: z.boolean().default(true),
      allow_messages: z.boolean().default(false),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const baseSlug = slugify(data.name) || 'evento';
    let slug = baseSlug;
    let attempt = 0;
    // Find a free slug (cheap loop, RLS-restricted check is fine globally because slug is unique)
    while (attempt < 5) {
      const { data: hit } = await supabase
        .from('events')
        .select('id')
        .eq('slug', slug)
        .maybeSingle();
      if (!hit) break;
      attempt += 1;
      slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const { data: created, error } = await supabase
      .from('events')
      .insert({
        user_id: userId,
        name: data.name,
        event_date: data.event_date ?? null,
        location: data.location ?? null,
        slug,
        allow_videos: data.allow_videos,
        allow_messages: data.allow_messages,
        is_active: true,
      })
      .select('id, slug')
      .single();
    if (error || !created) throw new Error(error?.message ?? 'Failed to create event');

    // Provision Drive folders. If Google isn't connected yet, swallow the error
    // so the event still exists — the user can connect Drive later.
    try {
      await provisionEventDriveFolders({ data: { eventId: created.id } });
    } catch (e) {
      console.error('[createEvent] Drive provisioning failed', e);
    }

    return created;
  });
