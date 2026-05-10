import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { MarryBoxLogo } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  PrimaryButton,
  GhostButton,
  MobileShell,
} from '@/components/marrybox/primitives';
import { cx } from '@/lib/cx';

export const Route = createFileRoute('/onboarding')({
  head: () => ({
    meta: [
      { title: 'Conectar Google Drive — MarryBox' },
      {
        name: 'description',
        content:
          'Conecte o Google Drive de vocês para que cada foto e vídeo do casamento chegue direto à pasta certa.',
      },
      { property: 'og:title', content: 'Conectar Google Drive — MarryBox' },
      {
        property: 'og:description',
        content: 'Configure o armazenamento vitalício do álbum em 30 segundos.',
      },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const nav = useNavigate();
  return (
    <MobileShell className="px-7 pt-14 pb-8">
      <div className="flex items-center justify-between">
        <MarryBoxLogo size={18} withWord={false} />
        <div className="font-mono text-[11px] text-ink-3">02 / 03</div>
      </div>
      <div className="h-1 bg-line rounded-full mt-3 overflow-hidden">
        <div className="h-full bg-ink" style={{ width: '66%' }} />
      </div>

      <div className="mt-12">
        <div className="eyebrow mb-3">Configurar armazenamento</div>
        <h1 className="display text-[38px] m-0 leading-[1.05]">
          Conectem o Google Drive de vocês.
        </h1>
        <p className="text-ink-2 text-[15px] mt-4 leading-[1.55]">
          Cada foto e vídeo enviado pelos convidados vai direto para uma pasta no Drive de
          vocês. Sem custo extra. Acesso vitalício.
        </p>
      </div>

      <div className="mt-8 bg-surface border border-line rounded-[18px] p-[18px]">
        <div className="flex items-center gap-3">
          {Icon.drive(22)}
          <div className="flex-1">
            <div className="text-[14px] font-medium">MarryBox</div>
            <div className="font-mono text-[11px] text-ink-3">Pasta no seu Drive</div>
          </div>
        </div>
        <div className="mt-3.5 pl-2 border-l border-line flex flex-col gap-2">
          <div className="flex items-center gap-2.5 text-[13px]">
            <span className="w-3.5 h-[11px] bg-accent rounded-sm" /> Giovana & Vitor —
            24.05.2026
          </div>
          <div className="flex items-center gap-2.5 text-[12.5px] text-ink-2 pl-[22px]">
            <span className="w-3 h-[9px] bg-line-2 rounded-sm" /> Fotos
          </div>
          <div className="flex items-center gap-2.5 text-[12.5px] text-ink-2 pl-[22px]">
            <span className="w-3 h-[9px] bg-line-2 rounded-sm" /> Videos
          </div>
        </div>
      </div>

      <div className="mt-7">
        <div className="eyebrow mb-3.5">O que pediremos</div>
        {[
          { t: 'Criar uma pasta no Drive de vocês', d: 'Apenas uma — chamada MarryBox.' },
          { t: 'Salvar fotos e vídeos nessa pasta', d: 'Nada fora dela é tocado.' },
          { t: 'Ler para mostrar a galeria', d: 'Só os arquivos que o MarryBox criar.' },
        ].map((p, i) => (
          <div
            key={i}
            className={cx(
              'flex gap-3.5 py-3 border-b border-line',
              i === 0 && 'border-t',
            )}
          >
            <div className="w-[22px] h-[22px] rounded-full border border-ink flex items-center justify-center flex-shrink-0 mt-0.5">
              {Icon.check(12)}
            </div>
            <div>
              <div className="text-[14px] font-medium">{p.t}</div>
              <div className="text-[12.5px] text-ink-2 mt-0.5">{p.d}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex-1" />
      <PrimaryButton
        block
        className="mt-7 !h-14"
        onClick={() => {
          window.location.href = '/api/auth/google/start';
        }}
      >
        {Icon.google(18)} Conectar Google Drive
      </PrimaryButton>
      <GhostButton block className="mt-2" onClick={() => nav({ to: '/app' })}>
        Pular por agora
      </GhostButton>
    </MobileShell>
  );
}
