import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Monogram } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import { PrimaryButton, ImgPlaceholder, MobileShell } from '@/components/marrybox/primitives';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/e/$slug/')({
  head: ({ params }) => ({
    meta: [
      { title: `Álbum do casamento — MarryBox` },
      { name: 'description', content: 'Bem-vindos ao álbum digital do casamento. Sem app, sem login.' },
      { property: 'og:title', content: `Álbum dos noivos · ${params.slug}` },
      { property: 'og:description', content: 'Tire fotos. Eternize o momento.' },
    ],
  }),
  component: GuestLandingPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  event_date: string | null;
  location: string | null;
  is_active: boolean;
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

function GuestLandingPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [state, setState] = React.useState<'loading' | 'ready' | 'closed' | 'missing'>('loading');

  React.useEffect(() => {
    supabase
      .from('events')
      .select('id, name, slug, event_date, location, is_active')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) {
          setState('missing');
        } else if (!data.is_active) {
          setEvent(data as EventRow);
          setState('closed');
        } else {
          setEvent(data as EventRow);
          setState('ready');
        }
      });
  }, [slug]);

  if (state === 'loading') {
    return (
      <MobileShell className="px-6 pt-14 items-center justify-center text-center">
        <div className="font-mono text-[11px] text-ink-3 tracking-[0.18em]">CARREGANDO…</div>
      </MobileShell>
    );
  }

  if (state === 'missing') {
    return (
      <MobileShell className="px-6 pt-14 pb-10 items-center text-center">
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="eyebrow">EVENTO NÃO ENCONTRADO</div>
          <h1 className="display text-[36px] m-0 leading-[1.05]">
            Esse link<br /><em className="italic">não existe.</em>
          </h1>
          <p className="text-[14px] text-ink-2 px-6 leading-[1.55]">
            Confira o QR Code com os noivos. Pode ter sido gerado para outro evento.
          </p>
        </div>
      </MobileShell>
    );
  }

  if (state === 'closed') {
    return (
      <MobileShell className="px-6 pt-14 pb-10 items-center text-center">
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="eyebrow">EVENTO ENCERRADO</div>
          <h1 className="display text-[36px] m-0 leading-[1.05]">
            {event?.name}
          </h1>
          <p className="text-[14px] text-ink-2 px-6 leading-[1.55]">
            Os noivos encerraram o álbum digital. Obrigado por ter participado da celebração.
          </p>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell className="relative">
      <div className="px-6 pt-14 flex items-center justify-between">
        <Monogram size={36} />
        <span className="font-mono text-[10px] text-ink-3 tracking-[0.18em]">SEM APP · SEM LOGIN</span>
      </div>

      <div className="px-6 pt-10 pb-6 text-center">
        <div className="eyebrow mb-3">{formatLongDate(event!.event_date).toUpperCase()}</div>
        <h1 className="display text-[44px] m-0 leading-none">{event!.name}</h1>
        {event!.location && (
          <div className="font-mono text-[11px] text-ink-3 tracking-[0.16em] mt-3">
            {event!.location.toUpperCase()}
          </div>
        )}
        <p className="text-[14.5px] text-ink-2 mt-5 leading-[1.55] px-3">
          Bem-vindos ao nosso casamento.<br />
          Cada foto que você tirar aqui vai parar no álbum digital dos noivos — para sempre.
        </p>
      </div>

      <div className="px-6">
        <ImgPlaceholder label="Casal · save-the-date" ratio="4/3" className="!rounded-[18px]" />
      </div>

      <div className="flex-1" />

      <div className="px-5 pt-6 pb-10">
        <PrimaryButton block className="!h-[60px] !text-[16px]" onClick={() => nav({ to: '/e/$slug/capture', params: { slug } })}>
          {Icon.camera(20)} Tirar uma foto
        </PrimaryButton>
        <p className="text-center text-[11.5px] text-ink-3 mt-4">
          A câmera do seu celular abrirá em tela cheia.
        </p>
      </div>
    </MobileShell>
  );
}
