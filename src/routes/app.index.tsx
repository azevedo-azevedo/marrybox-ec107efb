import * as React from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { MarryBoxLogo } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  PrimaryButton,
  SecondaryButton,
  MobileShell,
} from '@/components/marrybox/primitives';
import { cx } from '@/lib/cx';
import { supabase } from '@/integrations/supabase/client';
import { provisionEventDriveFolders } from '@/server/drive.functions';

export const Route = createFileRoute('/app/')({
  head: () => ({
    meta: [
      { title: 'Dashboard — MarryBox' },
      { name: 'description', content: 'Painel do casal com checklist do evento.' },
    ],
  }),
  component: DashboardPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  event_date: string | null;
  location: string | null;
  is_active: boolean;
  qr_shared: boolean;
  drive_folder_id: string | null;
  created_at: string;
};

type Profile = {
  id: string;
  couple_name: string | null;
  google_access_token: string | null;
};

function formatLongDate(d: string | null) {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function daysDiff(dateStr: string | null): { days: number; passed: boolean } | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  return { days: Math.abs(diff), passed: diff < 0 };
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-[10px] text-ink-3 tracking-[0.12em] uppercase">
        {label}
      </div>
      <div className="display text-[26px] mt-1">{value}</div>
    </div>
  );
}

function DashboardPage() {
  const nav = useNavigate();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [events, setEvents] = React.useState<EventRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [stats, setStats] = React.useState<{ photos: number; videos: number }>({
    photos: 0,
    videos: 0,
  });
  const [provisioning, setProvisioning] = React.useState(false);
  const [togglingActive, setTogglingActive] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!menuOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  // Load profile + events
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        nav({ to: '/login' });
        return;
      }
      const [{ data: prof }, { data: evs }] = await Promise.all([
        supabase
          .from('users')
          .select('id, couple_name, google_access_token')
          .eq('id', auth.user.id)
          .maybeSingle(),
        supabase
          .from('events')
          .select('id, name, slug, event_date, location, is_active, qr_shared, drive_folder_id, created_at')
          .eq('user_id', auth.user.id)
          .order('created_at', { ascending: false }),
      ]);
      if (cancelled) return;
      setProfile((prof as Profile) ?? { id: auth.user.id, couple_name: null, google_access_token: null });
      setEvents((evs as EventRow[]) ?? []);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [nav]);

  // Pick most recent event (Phase 2: support multiple)
  const event = events[0] ?? null;

  // Load + subscribe upload stats
  React.useEffect(() => {
    if (!event) return;
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from('uploads')
        .select('file_type')
        .eq('event_id', event.id);
      if (cancelled || !data) return;
      const photos = data.filter((u) => u.file_type === 'photo').length;
      const videos = data.filter((u) => u.file_type === 'video').length;
      setStats({ photos, videos });
    };
    load();
    const channel = supabase
      .channel(`dashboard-uploads-${event.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'uploads', filter: `event_id=eq.${event.id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [event]);

  const countdown = event ? daysDiff(event.event_date) : null;

  async function handleProvision() {
    if (!event || provisioning) return;
    setProvisioning(true);
    try {
      await provisionEventDriveFolders({ data: { eventId: event.id } });
      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        const { data: updatedEvs } = await supabase
          .from('events')
          .select('id, name, slug, event_date, location, is_active, qr_shared, drive_folder_id, created_at')
          .eq('user_id', auth.user.id)
          .order('created_at', { ascending: false });
        if (updatedEvs) setEvents(updatedEvs as EventRow[]);
      }
    } catch (e) {
      console.error('Provisioning failed', e);
      alert('Falha ao criar pasta no Drive. Tente novamente.');
    } finally {
      setProvisioning(false);
    }
  }

  async function toggleActive() {
    if (!event || togglingActive) return;
    const next = !event.is_active;
    setTogglingActive(true);
    setEvents((prev) =>
      prev.map((e) => (e.id === event.id ? { ...e, is_active: next } : e)),
    );
    await supabase.from('events').update({ is_active: next }).eq('id', event.id);
    setTogglingActive(false);
  }

  const checklist = React.useMemo(() => {
    const driveConnected = !!profile?.google_access_token;
    const driveFolderReady = !!event?.drive_folder_id;
    return [
      { d: !!profile, t: 'Conta criada' },
      {
        d: driveConnected,
        t: 'Google Drive conectado',
        action: driveConnected ? undefined : () => nav({ to: '/onboarding' }),
      },
      {
        d: !!event,
        t: event ? `Evento "${event.name}" criado` : 'Criar primeiro evento',
        action: event ? undefined : () => nav({ to: '/app/new' }),
      },
      {
        d: driveFolderReady,
        t: driveFolderReady
          ? 'Pasta no Drive pronta'
          : provisioning
            ? 'Criando pasta no Drive…'
            : 'Criar pasta no Drive',
        action: event && !driveFolderReady && !provisioning ? handleProvision : undefined,
      },
      {
        d: !!event?.qr_shared,
        t: 'QR Code compartilhado',
        action:
          event && !event.qr_shared
            ? () => nav({ to: '/app/event/$id/qr', params: { id: event.id } })
            : undefined,
      },
      { d: false, t: 'Testar a câmera no celular' },
      { d: false, t: 'Configurar slideshow do telão' },
    ];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, event, nav, provisioning]);

  return (
    <MobileShell className="overflow-auto">
      <div className="px-6 pt-14 pb-4 flex items-center justify-between">
        <MarryBoxLogo size={16} withWord={false} />
        <div className="flex gap-2">
          <button className="w-9 h-9 flex items-center justify-center text-ink-2 rounded-full">
            {Icon.search(16)}
          </button>
          <button
            onClick={() => nav({ to: '/app/settings' })}
            className="w-9 h-9 flex items-center justify-center text-ink-2 rounded-full"
          >
            {Icon.cog(16)}
          </button>
        </div>
      </div>

      <div className="px-6 pt-5 pb-6">
        <div className="eyebrow mb-2">
          Olá{profile?.couple_name ? `, ${profile.couple_name}` : ''}
        </div>
        <h1 className="display text-[36px] m-0 leading-[1.05]">
          {!event && !loading && (
            <>Crie o seu <em className="italic">primeiro evento.</em></>
          )}
          {event && countdown && !countdown.passed && (
            <>Faltam <em className="italic">{countdown.days} dias</em><br />para o grande dia.</>
          )}
          {event && countdown && countdown.passed && countdown.days > 0 && (
            <>Aconteceu há <em className="italic">{countdown.days} dias.</em></>
          )}
          {event && countdown && countdown.passed && countdown.days === 0 && (
            <>É <em className="italic">hoje!</em></>
          )}
          {event && !countdown && (
            <>Seu <em className="italic">evento</em><br />está pronto.</>
          )}
          {loading && <span className="text-ink-3">Carregando…</span>}
        </h1>
      </div>

      {event && (
        <div className="px-6">
          <div className="bg-surface border border-line rounded-[18px] p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={toggleActive}
                disabled={togglingActive}
                className="font-mono text-[10px] px-2.5 py-1 rounded-full tracking-[0.12em] transition-colors flex items-center gap-1.5 disabled:opacity-60"
                style={
                  event.is_active
                    ? { background: 'var(--color-accent-bg)', color: 'var(--color-accent-ink)' }
                    : { background: 'var(--color-line)', color: 'var(--color-ink-2)' }
                }
              >
                <span
                  className={cx(
                    'w-1.5 h-1.5 rounded-full',
                    event.is_active ? 'bg-accent-ink' : 'bg-ink-3',
                  )}
                />
                {togglingActive ? '…' : event.is_active ? 'ATIVO' : 'INATIVO'}
              </button>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="p-1 text-ink-2"
                >
                  {Icon.more(16)}
                </button>
                {menuOpen && event && (
                  <div className="absolute right-0 top-8 z-50 bg-surface border border-line rounded-[14px] shadow-soft overflow-hidden min-w-[180px]">
                    <Link
                      to="/app/event/$id"
                      params={{ id: event.id }}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-[14px] text-ink hover:bg-line/40 transition-colors border-b border-line"
                    >
                      {Icon.camera(14)} Ver álbum
                    </Link>
                    <Link
                      to="/app/event/$id/slideshow"
                      params={{ id: event.id }}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-[14px] text-ink hover:bg-line/40 transition-colors border-b border-line"
                    >
                      {Icon.spark(14)} Slideshow
                    </Link>
                    <button
                      onClick={async () => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        await navigator.clipboard.writeText(`${origin}/e/${event.slug}`);
                        setCopied(true);
                        setMenuOpen(false);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-[14px] text-ink hover:bg-line/40 transition-colors border-b border-line"
                    >
                      {Icon.share(14)} {copied ? 'Link copiado!' : 'Copiar link'}
                    </button>
                    <Link
                      to="/app/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-[14px] text-ink hover:bg-line/40 transition-colors"
                    >
                      {Icon.cog(14)} Configurações
                    </Link>
                  </div>
                )}
              </div>
            </div>
            <div className="display text-[30px] leading-[1.05]">{event.name}</div>
            <div className="text-[13px] text-ink-2 mt-1">
              {formatLongDate(event.event_date)}
              {event.location ? ` · ${event.location}` : ''}
            </div>

            <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-line">
              <Stat label="Fotos" value={String(stats.photos)} />
              <Stat label="Vídeos" value={String(stats.videos)} />
              <Stat label="Total" value={String(stats.photos + stats.videos)} />
            </div>
            <div className="flex gap-2 mt-4">
              <Link
                to="/app/event/$id/qr"
                params={{ id: event.id }}
                className="flex-1"
              >
                <PrimaryButton block>{Icon.qr(14)} Ver QR Code</PrimaryButton>
              </Link>
              <Link to="/app/event/$id" params={{ id: event.id }}>
                <SecondaryButton className="!w-[52px] !px-0">
                  {Icon.share(16)}
                </SecondaryButton>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Phase 2: list additional events */}
      {events.length > 1 && (
        <div className="px-6 pt-6">
          <div className="eyebrow mb-3">Outros eventos</div>
          {events.slice(1).map((e) => (
            <Link
              key={e.id}
              to="/app/event/$id"
              params={{ id: e.id }}
              className="block py-3 border-b border-line"
            >
              <div className="text-[14px] text-ink">{e.name}</div>
              <div className="text-[12px] text-ink-3">{formatLongDate(e.event_date)}</div>
            </Link>
          ))}
        </div>
      )}

      <div className="px-6 pt-8 pb-6">
        <div className="eyebrow mb-3.5">Checklist do evento</div>
        {checklist.map((it, i) => (
          <button
            key={i}
            onClick={it.action}
            disabled={!it.action}
            className={cx(
              'w-full text-left flex items-center gap-3 py-3.5 border-b border-line',
              i === 0 && 'border-t',
            )}
          >
            <div
              className={cx(
                'w-[18px] h-[18px] rounded-full flex items-center justify-center flex-shrink-0',
                it.d ? 'bg-ink text-bone border border-ink' : 'border border-line-2',
              )}
            >
              {it.d && Icon.check(11)}
            </div>
            <div className="flex-1">
              <div
                className={cx(
                  'text-[14px]',
                  it.d ? 'text-ink-2 line-through' : 'text-ink',
                )}
              >
                {it.t}
              </div>
            </div>
            {!it.d && it.action && <span className="text-ink-3">{Icon.arrowR(14)}</span>}
          </button>
        ))}
      </div>

      <div className="px-6 pb-24">
        <button
          onClick={() => nav({ to: '/app/new' })}
          className="w-full p-5 rounded-[14px] border border-dashed border-line-2 bg-transparent flex items-center justify-center gap-2 text-ink-2 text-[14px]"
        >
          {Icon.plus(14)} Novo evento
        </button>
      </div>
    </MobileShell>
  );
}
