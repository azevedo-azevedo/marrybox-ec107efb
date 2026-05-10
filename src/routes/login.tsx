import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { MarryBoxLogo } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  PrimaryButton,
  SecondaryButton,
  TextField,
  MobileShell,
} from '@/components/marrybox/primitives';
import { api } from '@/lib/marrybox-data';
import { lovable } from '@/integrations/lovable';

export const Route = createFileRoute('/login')({
  head: () => ({
    meta: [
      { title: 'Entrar — MarryBox' },
      {
        name: 'description',
        content:
          'Crie sua conta MarryBox em 30 segundos e comece o álbum digital do casamento de vocês.',
      },
      { property: 'og:title', content: 'Entrar — MarryBox' },
      {
        property: 'og:description',
        content: 'Vamos começar a história de vocês.',
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [coupleName, setCoupleName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const handleContinue = () => {
    const e = email.trim();
    const c = coupleName.trim();
    if (!e || !c) {
      setError('Preencha email e nome do casal para continuar.');
      return;
    }
    if (!isValidEmail(e)) {
      setError('Informe um email válido.');
      return;
    }
    setError(null);
    nav({ to: '/onboarding' });
  };

  return (
    <MobileShell className="px-7 pt-14 pb-8">
      <div className="flex-1 flex flex-col">
        <MarryBoxLogo size={18} />
        <div className="mt-16">
          <div className="eyebrow mb-3">Bem-vindos</div>
          <h1 className="display text-[44px] m-0 leading-none">
            Vamos começar a
            <br />
            <em className="italic">história de vocês.</em>
          </h1>
          <p className="text-ink-2 text-[15px] mt-4 leading-[1.5]">
            Crie sua conta em 30 segundos. As fotos do casamento vão direto para o Drive
            de vocês.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3.5">
          <button
            onClick={async () => {
              const result = await lovable.auth.signInWithOAuth('google', {
                redirect_uri: window.location.origin,
              });
              if (result.error) {
                console.error('Google sign-in error:', result.error);
                return;
              }
              if (result.redirected) return;
              nav({ to: '/onboarding' });
            }}
            className="inline-flex items-center justify-center gap-2 w-full h-14 rounded-full bg-surface border border-line-2 text-[15px] font-medium text-ink"
          >
            {Icon.google(20)} Continuar com Google
          </button>
          <SecondaryButton block className="!h-14">
            Continuar com email
          </SecondaryButton>
        </div>

        <div className="rule-label mt-7">Ou</div>

        <div className="mt-7 flex flex-col gap-3.5">
          <TextField
            label="Email"
            type="email"
            placeholder="voces@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Nome do casal"
            placeholder="Giovana & Vitor"
            value={coupleName}
            onChange={(e) => setCoupleName(e.target.value)}
          />
          {error && (
            <p className="text-[13px] text-red-600 mt-1" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
      <div className="mt-6">
        <PrimaryButton block onClick={handleContinue}>
          Continuar {Icon.arrowR(14)}
        </PrimaryButton>
        <p className="text-center text-[12px] text-ink-3 mt-4">
          Ao continuar, vocês concordam com os{' '}
          <span className="underline text-ink-2">termos</span> e a{' '}
          <span className="underline text-ink-2">privacidade</span>.
        </p>
      </div>
    </MobileShell>
  );
}
