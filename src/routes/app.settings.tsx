import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Monogram } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  SecondaryButton,
  Toggle,
  MobileShell,
} from '@/components/marrybox/primitives';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/app/settings')({
  head: () => ({
    meta: [
      { title: 'Configurações — MarryBox' },
      { name: 'description', content: 'Conta, evento, armazenamento e plano.' },
    ],
  }),
  component: SettingsPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  event_date: string | null;
  allow_videos: boolean;
  allow_messages: boolean;
  is_active: boolean;
  drive_folder_id: string | null;
  frame_url: string | null;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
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
  onChange,
  loading,
}: {
  label: string;
  value?: string;
  toggle?: boolean;
  on?: boolean;
  onChange?: (v: boolean) => void;
  loading?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-t border-line first:border-t-0">
      <div className="flex-1 text-[14px]">{label}</div>
      {toggle ? (
        <Toggle on={on} onChange={onChange} />
      ) : (
        <>
          <span className="text-[13.5px] text-ink-2 truncate max-w-[160px]">
            {loading ? '…' : (value ?? '—')}
          </span>
          {value && <span className="text-ink-3">{Icon.arrowR(13)}</span>}
        </>
      )}
    </div>
  );
}

function SettingsPage() {
  const nav = useNavigate();
  const [email, setEmail] = React.useState<string | null>(null);
  const [coupleName, setCoupleName] = React.useState<string | null>(null);
  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [uploadingFrame, setUploadingFrame] = React.useState(false);
  const [userId, setUserId] = React.useState<string | null>(null);
  const frameInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { nav({ to: '/login' }); return; }

      const [{ data: prof }, { data: evs }] = await Promise.all([
        supabase
          .from('users')
          .select('couple_name')
          .eq('id', auth.user.id)
          .maybeSingle(),
        supabase
          .from('events')
          .select('id, name, slug, event_date, allow_videos, allow_messages, is_active, drive_folder_id, frame_url')
          .eq('user_id', auth.user.id)
          .order('created_at', { ascending: false })
          .limit(1),
      ]);

      if (cancelled) return;
      setEmail(auth.user.email ?? null);
      setUserId(auth.user.id);
      setCoupleName((prof as { couple_name: string | null } | null)?.couple_name ?? null);
      setEvent(((evs as EventRow[] | null)?.[0]) ?? null);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [nav]);

  async function updateEvent(field: 'allow_videos' | 'allow_messages' | 'is_active', value: boolean) {
    if (!event) return;
    setEvent((prev) => prev ? { ...prev, [field]: value } : prev);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('events') as any).update({ [field]: value }).eq('id', event.id);
  }

  async function handleFrameUpload(file: File) {
    if (!event || !userId) return;
    setUploadingFrame(true);
    try {
      const path = `${userId}/${event.id}/frame.png`;
      const { error } = await supabase.storage
        .from('event-frames')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from('event-frames').getPublicUrl(path);
      await supabase.from('events').update({ frame_url: publicUrl }).eq('id', event.id);
      setEvent((prev) => prev ? { ...prev, frame_url: publicUrl } : prev);
    } finally {
      setUploadingFrame(false);
    }
  }

  async function removeFrame() {
    if (!event || !userId) return;
    const path = `${userId}/${event.id}/frame.png`;
    await supabase.storage.from('event-frames').remove([path]);
    await supabase.from('events').update({ frame_url: null }).eq('id', event.id);
    setEvent((prev) => prev ? { ...prev, frame_url: null } : prev);
  }

  async function signOut() {
    await supabase.auth.signOut();
    nav({ to: '/login' });
  }

  const dateLabel = event?.event_date
    ? event.event_date.split('-').reverse().join('.')
    : undefined;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'marrybox.netlify.app';
  const eventUrl = event
    ? `${origin.replace(/^https?:\/\//, '')}/e/${event.slug}`
    : undefined;

  const drivePath = event?.drive_folder_id
    ? `MarryBox / ${event.name}`
    : event ? 'Não configurado' : undefined;

  const displayName = coupleName ?? (email?.split('@')[0] ?? null);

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
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-medium truncate">
              {loading ? '…' : (displayName ?? 'Minha conta')}
            </div>
            <div className="text-[12.5px] text-ink-2 truncate">{loading ? '…' : (email ?? '')}</div>
          </div>
          <span className="text-ink-3">{Icon.arrowR(14)}</span>
        </div>
      </div>

      <Section title="Evento">
        <Row label="Nome" value={event?.name} loading={loading} />
        <Row label="Data" value={dateLabel} loading={loading} />
        <Row label="URL" value={eventUrl} loading={loading} />
        <Row
          label="Permitir vídeos"
          toggle
          on={event?.allow_videos}
          onChange={(v) => updateEvent('allow_videos', v)}
        />
        <Row
          label="Recados dos convidados"
          toggle
          on={event?.allow_messages}
          onChange={(v) => updateEvent('allow_messages', v)}
        />
        <Row
          label="Galeria pública"
          toggle
          on={event?.is_active}
          onChange={(v) => updateEvent('is_active', v)}
        />
        {/* Frame upload row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-t border-line">
          <div className="flex-1">
            <div className="text-[14px]">Moldura do evento</div>
            {event?.frame_url && (
              <div className="text-[11.5px] text-ink-3 mt-0.5">PNG configurado</div>
            )}
          </div>
          {event?.frame_url ? (
            <div className="flex items-center gap-2">
              <img
                src={event.frame_url}
                alt="moldura"
                className="w-9 h-9 rounded-md object-cover border border-line"
              />
              <button
                onClick={removeFrame}
                className="text-[12px] text-danger px-2 py-1 rounded-md border border-danger/30"
              >
                Remover
              </button>
            </div>
          ) : (
            <button
              onClick={() => frameInputRef.current?.click()}
              disabled={uploadingFrame || loading}
              className="text-[13px] text-accent-ink px-3 py-1.5 rounded-full border border-accent-ink/40 disabled:opacity-50"
            >
              {uploadingFrame ? 'Enviando…' : 'Escolher PNG'}
            </button>
          )}
          <input
            ref={frameInputRef}
            type="file"
            accept="image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFrameUpload(f);
              e.target.value = '';
            }}
          />
        </div>
      </Section>

      <Section title="Armazenamento">
        <Row label="Conta Google" value={email ?? undefined} loading={loading} />
        <Row label="Pasta no Drive" value={drivePath} loading={loading} />
        <Row label="Sincronização" value="Em tempo real" />
      </Section>

      <div className="px-6 pt-6 pb-20">
        <SecondaryButton block className="!text-danger !border-transparent" onClick={signOut}>
          Sair da conta
        </SecondaryButton>
      </div>
    </MobileShell>
  );
}
