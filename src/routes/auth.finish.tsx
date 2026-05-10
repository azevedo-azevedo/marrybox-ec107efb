import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MobileShell } from '@/components/marrybox/primitives';

export const Route = createFileRoute('/auth/finish')({
  component: AuthFinishPage,
});

function AuthFinishPage() {
  const nav = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenHash = params.get('token_hash');
    if (!tokenHash) {
      setError('Token ausente.');
      return;
    }
    (async () => {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'magiclink',
      });
      if (error) {
        setError(error.message);
        return;
      }
      nav({ to: '/onboarding' });
    })();
  }, [nav]);

  return (
    <MobileShell className="px-7 pt-14 pb-8 items-center justify-center text-center">
      {error ? (
        <div className="text-sm text-ink-2">
          Falha ao concluir login: {error}
        </div>
      ) : (
        <div className="text-sm text-ink-2">Concluindo login…</div>
      )}
    </MobileShell>
  );
}
