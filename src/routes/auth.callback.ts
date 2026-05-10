import { createFileRoute } from '@tanstack/react-router';
import {
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from '@/server/google.server';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

export const Route = createFileRoute('/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = `${url.protocol}//${url.host}`;
        const code = url.searchParams.get('code');
        const error = url.searchParams.get('error');
        const state = url.searchParams.get('state');

        if (error || !code) {
          return Response.redirect(
            `${origin}/login?error=${encodeURIComponent(error ?? 'missing_code')}`,
            302,
          );
        }

        // Verify state cookie (CSRF)
        const cookieHeader = request.headers.get('cookie') ?? '';
        const stateCookie = cookieHeader
          .split(';')
          .map((c) => c.trim())
          .find((c) => c.startsWith('g_oauth_state='))
          ?.split('=')[1];
        if (!state || !stateCookie || state !== stateCookie) {
          return Response.redirect(`${origin}/login?error=invalid_state`, 302);
        }

        try {
          const tokens = await exchangeCodeForTokens(code, origin);
          const profile = await getGoogleUserInfo(tokens.access_token);

          if (!profile.email_verified) {
            return Response.redirect(`${origin}/login?error=email_unverified`, 302);
          }

          // Find or create the Supabase auth user by email.
          let userId: string | undefined;
          const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
          const found = existing.users.find(
            (u) => u.email?.toLowerCase() === profile.email.toLowerCase(),
          );
          if (found) {
            userId = found.id;
          } else {
            const { data: created, error: createErr } =
              await supabaseAdmin.auth.admin.createUser({
                email: profile.email,
                email_confirm: true,
                user_metadata: {
                  couple_name: profile.name ?? null,
                  full_name: profile.name ?? null,
                  avatar_url: profile.picture ?? null,
                  provider: 'google',
                },
              });
            if (createErr || !created.user) {
              throw new Error(createErr?.message ?? 'Failed to create user');
            }
            userId = created.user.id;
          }

          // Upsert Google tokens into public.users (trigger creates the row,
          // but we upsert in case the user already existed).
          await supabaseAdmin.from('users').upsert(
            {
              id: userId!,
              email: profile.email,
              couple_name: profile.name ?? null,
              google_email: profile.email,
              google_access_token: tokens.access_token,
              // Only overwrite refresh_token when Google returns a new one
              ...(tokens.refresh_token
                ? { google_refresh_token: tokens.refresh_token }
                : {}),
            },
            { onConflict: 'id' },
          );

          // Generate a magic link to hand off a session to the browser.
          const { data: linkData, error: linkErr } =
            await supabaseAdmin.auth.admin.generateLink({
              type: 'magiclink',
              email: profile.email,
            });
          if (linkErr || !linkData?.properties?.hashed_token) {
            throw new Error(linkErr?.message ?? 'Failed to generate session link');
          }

          const tokenHash = linkData.properties.hashed_token;
          const dest = new URL(`${origin}/auth/finish`);
          dest.searchParams.set('token_hash', tokenHash);

          return new Response(null, {
            status: 302,
            headers: {
              Location: dest.toString(),
              // Clear the state cookie
              'Set-Cookie': `g_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`,
            },
          });
        } catch (e) {
          console.error('[auth/callback] error', e);
          const msg = e instanceof Error ? e.message : 'oauth_failed';
          return Response.redirect(
            `${origin}/login?error=${encodeURIComponent(msg)}`,
            302,
          );
        }
      },
    },
  },
});
