import { createFileRoute } from '@tanstack/react-router';
import { buildGoogleAuthUrl } from '@/server/google.server';

export const Route = createFileRoute('/api/auth/google/start')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = `${url.protocol}//${url.host}`;
        const state = crypto.randomUUID();
        const authUrl = buildGoogleAuthUrl(origin, state);
        return new Response(null, {
          status: 302,
          headers: {
            Location: authUrl,
            'Set-Cookie': `g_oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600; Secure`,
          },
        });
      },
    },
  },
});
