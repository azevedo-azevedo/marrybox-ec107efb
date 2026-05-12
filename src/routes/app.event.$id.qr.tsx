import * as React from 'react';
import { createFileRoute, useRouter, Link } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Monogram } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import { PrimaryButton, SecondaryButton, MobileShell } from '@/components/marrybox/primitives';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/app/event/$id/qr')({
  head: () => ({
    meta: [
      { title: 'QR Code do evento — MarryBox' },
      { name: 'description', content: 'Imprima e compartilhe o QR Code do casamento.' },
    ],
  }),
  component: EventQRPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  event_date: string | null;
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

function EventQRPage() {
  const { id } = Route.useParams();
  const router = useRouter();
  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [loading, setLoading] = React.useState(true);
  const qrCardRef = React.useRef<HTMLDivElement>(null);
  const qrSvgRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    supabase
      .from('events')
      .select('id, name, slug, event_date')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setEvent(data as EventRow | null);
        setLoading(false);
      });
    // Mark QR as shared (best-effort; ignored if RLS blocks).
    supabase.from('events').update({ qr_shared: true }).eq('id', id).then(() => {});
  }, [id]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const eventUrl = event ? `${origin}/e/${event.slug}` : '';
  const displayUrl = event
    ? `${origin.replace(/^https?:\/\//, '')}/e/${event.slug}`
    : '';

  function downloadPng() {
    const svg = qrSvgRef.current?.querySelector('svg');
    if (!svg || !event) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 1024;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `marrybox-${event.slug}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, 'image/png');
    };
    img.src = url;
  }

  async function share() {
    if (!event) return;
    const shareData = {
      title: `${event.name} — MarryBox`,
      text: `Mande suas fotos para o álbum dos noivos: ${eventUrl}`,
      url: eventUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(eventUrl);
        alert('Link copiado!');
      }
    } catch (e) {
      console.warn('share cancelled', e);
    }
  }

  function printQR() {
    window.print();
  }

  if (!loading && !event) {
    return (
      <MobileShell className="bg-bone-2 px-6 pt-14 pb-8">
        <div className="flex items-center justify-between">
          <button onClick={() => router.history.back()} className="p-1 text-ink">
            {Icon.arrowL(20)}
          </button>
          <span className="font-mono text-[11px] text-ink-3">QR do evento</span>
          <span className="w-7" />
        </div>
        <div className="mt-16 text-center">
          <div className="eyebrow mb-2.5">Nenhum evento ainda</div>
          <h1 className="display text-[28px] leading-[1.1] px-4">
            Crie o evento de vocês<br />para gerar o QR Code.
          </h1>
          <p className="text-ink-2 text-[14px] mt-4 px-6">
            O QR aponta para a página pública do casamento. Antes precisamos cadastrar nome, data e local.
          </p>
        </div>
        <div className="mt-10">
          <Link to="/app/new">
            <PrimaryButton block>Criar evento {Icon.arrowR(14)}</PrimaryButton>
          </Link>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell className="bg-bone-2 px-6 pt-14 pb-8 print-shell">
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => router.history.back()} className="p-1 text-ink">
          {Icon.arrowL(20)}
        </button>
        <span className="font-mono text-[11px] text-ink-3">QR do evento</span>
        <span className="w-7" />
      </div>

      <div className="mt-7 text-center print:hidden">
        <div className="eyebrow mb-2.5">O QR Code está pronto</div>
        <div className="display text-[28px] leading-[1.1] px-5">
          Imprima, compartilhe<br />e a festa começa.
        </div>
      </div>

      <div
        ref={qrCardRef}
        className="qr-card mt-8 p-7 bg-surface rounded-[24px] border border-line text-center shadow-soft"
      >
        <div className="flex justify-center"><Monogram size={36} /></div>
        <div className="display text-[26px] mt-3.5">
          {loading ? '...' : event?.name ?? 'Evento'}
        </div>
        <div className="font-mono text-[11px] text-ink-2 tracking-[0.18em] mt-1">
          {formatLongDate(event?.event_date ?? null).toUpperCase()}
        </div>
        <div ref={qrSvgRef} className="mt-5 flex justify-center">
          {event ? (
            <QRCodeSVG
              value={eventUrl}
              size={220}
              level="M"
              bgColor="#ffffff"
              fgColor="#0E0C0A"
              includeMargin={false}
            />
          ) : (
            <div className="w-[220px] h-[220px] bg-line/40 rounded" />
          )}
        </div>
        <div className="mt-4 text-[12px] text-ink-2">
          Aponte a câmera. Tire fotos. Reviva tudo com a gente.
        </div>
        <div className="font-mono text-[10.5px] text-ink-3 mt-3.5 tracking-[0.12em] break-all">
          {displayUrl}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 print:hidden">
        <SecondaryButton className="!flex-col !h-[76px] gap-2 !px-0" onClick={printQR}>
          {Icon.print(16)}<span className="text-[12px]">Imprimir</span>
        </SecondaryButton>
        <SecondaryButton className="!flex-col !h-[76px] gap-2 !px-0" onClick={downloadPng}>
          {Icon.download(16)}<span className="text-[12px]">PNG</span>
        </SecondaryButton>
        <SecondaryButton className="!flex-col !h-[76px] gap-2 !px-0" onClick={share}>
          {Icon.share(16)}<span className="text-[12px]">Compartilhar</span>
        </SecondaryButton>
      </div>

      <div className="mt-4 p-3.5 bg-surface border border-line rounded-[14px] flex gap-3 items-start print:hidden">
        <div className="w-7 h-7 rounded-full bg-accent-bg text-accent-ink flex items-center justify-center flex-shrink-0">
          {Icon.spark(12)}
        </div>
        <div className="flex-1">
          <div className="text-[13px] font-medium">Cartões prontos para imprimir</div>
          <div className="text-[12px] text-ink-2 mt-0.5">
            50 cartões 7×10cm em uma página A4. Cor e papel à sua escolha.
          </div>
        </div>
        <span className="text-ink-3">{Icon.arrowR(14)}</span>
      </div>
    </MobileShell>
  );
}
