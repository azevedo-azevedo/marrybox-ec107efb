import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Monogram } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  SecondaryButton,
  Toggle,
  MobileShell,
} from '@/components/marrybox/primitives';
import { COUPLE } from '@/lib/marrybox-data';

export const Route = createFileRoute('/app/settings')({
  head: () => ({
    meta: [
      { title: 'Configurações — MarryBox' },
      { name: 'description', content: 'Conta, evento, armazenamento e plano.' },
    ],
  }),
  component: SettingsPage,
});

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="px-6 pt-6">
      <div className="eyebrow mb-2.5">{title}</div>
      <div className="bg-surface border border-line rounded-[18px] overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  toggle,
  on,
}: {
  label: string;
  value?: string;
  toggle?: boolean;
  on?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-t border-line first:border-t-0">
      <div className="flex-1 text-[14px]">{label}</div>
      {toggle ? (
        <Toggle on={on} />
      ) : (
        <>
          <span className="text-[13.5px] text-ink-2">{value}</span>
          <span className="text-ink-3">{Icon.arrowR(13)}</span>
        </>
      )}
    </div>
  );
}

function SettingsPage() {
  const nav = useNavigate();
  return (
    <MobileShell className="overflow-auto">
      <div className="px-6 pt-14 pb-3 flex items-center justify-between">
        <button onClick={() => nav({ to: '/app' })} className="p-1">
          {Icon.arrowL(20)}
        </button>
        <span className="font-mono text-[11px] text-ink-3">Configurações</span>
        <span className="w-7" />
      </div>

      <div className="px-6 pt-3 pb-6">
        <h1 className="display text-[32px] m-0">Conta e evento</h1>
      </div>

      <div className="px-6">
        <div className="bg-surface border border-line rounded-[18px] p-[18px] flex items-center gap-3.5">
          <Monogram size={44} />
          <div className="flex-1">
            <div className="text-[15px] font-medium">
              {COUPLE.a} & {COUPLE.b}
            </div>
            <div className="text-[12.5px] text-ink-2">{COUPLE.email}</div>
          </div>
          <span className="text-ink-3">{Icon.arrowR(14)}</span>
        </div>
      </div>

      <Section title="Evento">
        <Row label="Nome" value="Giovana & Vitor" />
        <Row label="Data" value="24.05.2026" />
        <Row label="URL" value="marrybox.app/giovana-vitor" />
        <Row label="Permitir vídeos" toggle on />
        <Row label="Recados dos convidados" toggle />
        <Row label="Galeria pública" toggle />
      </Section>

      <Section title="Armazenamento">
        <Row label="Conta Google" value="casalgv@gmail.com" />
        <Row label="Pasta no Drive" value="MarryBox / G&V" />
        <Row label="Espaço usado" value="1.2 / 100 GB" />
        <Row label="Sincronização" value="Em tempo real" />
      </Section>

      <Section title="Notificações">
        <Row label="Email a cada upload" toggle />
        <Row label="Resumo diário" toggle on />
        <Row label="Marcos do evento" toggle on />
      </Section>

      <Section title="Plano">
        <Row label="Plano atual" value="Premium · R$ 447" />
        <Row label="Cápsula do tempo" value="Adicionar" />
      </Section>

      <div className="px-6 pt-5 pb-20">
        <SecondaryButton block className="!text-danger !border-transparent">
          Sair da conta
        </SecondaryButton>
      </div>
    </MobileShell>
  );
}
