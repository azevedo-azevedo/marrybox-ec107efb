import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { refreshGoogleAccessToken } from './google.server';

/**
 * Returns a valid Google access token for the authenticated user, refreshing
 * via the stored refresh_token when needed. Call this from any server function
 * that needs to hit the Google Drive API on the user's behalf.
 */
export const getValidGoogleToken = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;

    const { data: row, error } = await supabaseAdmin
      .from('users')
      .select('google_access_token, google_refresh_token')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row?.google_refresh_token) {
      throw new Error('Google account not connected');
    }

    // Always refresh to keep things simple and safe — Google tokens last 1h.
    // For production you could cache an expiry timestamp and skip the refresh.
    const refreshed = await refreshGoogleAccessToken(row.google_refresh_token);

    await supabaseAdmin
      .from('users')
      .update({ google_access_token: refreshed.access_token })
      .eq('id', userId);

    return { access_token: refreshed.access_token };
  });
