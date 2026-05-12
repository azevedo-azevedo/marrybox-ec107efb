import * as React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Monogram } from '@/components/marrybox/Logo';
import { supabase } from '@/integrations/supabase/client';
import { cx } from '@/lib/cx';

export const Route = createFileRoute('/app/event/$id/slideshow')({
  head: () => ({
    meta: [
      { title: 'Slideshow do telão — MarryBox' },
      { name: 'description', content: 'Modo telão 16:9 para projetar no salão.' },
    ],
  }),
  component: SlideshowPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  event_date: string | null;
};

type Upload = {
  id: string;
  filename: string;
  drive_file_id: string | null;
  drive_thumbnail_url: string | null;
  file_type: string;
  uploader_name: string | null;
  message: string | null;
  created_at: string;
};

function formatSlideshowDate(d: string | null) {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day)
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    .toUpperCase();
}

function SlideshowPage() {
  const { id } = Route.useParams();
  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [uploads, setUploads] = React.useState<Upload[]>([]);
  const [featuredIdx, setFeaturedIdx] = React.useState(0);

  // Load event
  React.useEffect(() => {
    supabase
      .from('events')
      .select('id, name, slug, event_date')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setEvent(data as EventRow | null));
  }, [id]);

  // Load uploads + realtime
  React.useEffect(() => {
    let mounted = true;
    supabase
      .from('uploads')
      .select('id, filename, drive_file_id, drive_thumbnail_url, file_type, uploader_name, message, created_at')
      .eq('event_id', id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (mounted && data) setUploads(data as Upload[]);
      });

    const channel = supabase
      .channel(`slideshow-uploads-${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'uploads', filter: `event_id=eq.${id}` },
        (payload) => {
          const row = payload.new as Upload;
          setUploads((prev) =>
            prev.some((u) => u.id === row.id) ? prev : [row, ...prev],
          );
          setFeaturedIdx(0);
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [id]);

  // Cycle featured photo every 8 seconds
  React.useEffect(() => {
    const photos = uploads.filter((u) => u.drive_thumbnail_url);
    if (photos.length < 2) return;
    const timer = setInterval(() => {
      setFeaturedIdx((i) => (i + 1) % photos.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [uploads]);

  const photos = uploads.filter((u) => u.drive_thumbnail_url);
  const featured = photos[featuredIdx % Math.max(photos.length, 1)] ?? null;
  const recent = uploads.slice(0, 5);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const eventUrl = event ? `${origin}/e/${event.slug}` : '';
  const total = uploads.length;
  const isVideo = featured?.file_type === 'video';

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#0E0C0A] text-white">
      {/* Blurred background — fills the screen, hides letterbox bars */}
      {featured?.drive_thumbnail_url && (
        <div
          key={`bg-${featured.id}`}
          className="absolute inset-0 transition-opacity duration-1000"
          style={{
            backgroundImage: `url(${featured.drive_thumbnail_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: 'blur(32px) brightness(0.35)',
            transform: 'scale(1.1)',
          }}
        />
      )}
      {!featured?.drive_thumbnail_url && <div className="absolute inset-0 bg-[#1a1714]" />}

      {/* Gradient overlay — top and bottom fade */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.8) 100%)' }}
      />

      {/* Centered featured media — correct aspect ratio, no stretch */}
      <div className="absolute inset-0 flex items-center justify-center px-4">
        {featured?.drive_thumbnail_url && !isVideo && (
          <img
            key={`main-${featured.id}`}
            src={featured.drive_thumbnail_url.replace(/=s\d+$/, '=s1600')}
            alt=""
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            style={{ maxHeight: 'calc(100vh - 180px)', transition: 'opacity 0.8s ease' }}
          />
        )}
        {featured?.drive_file_id && isVideo && (
          <iframe
            key={`vid-${featured.id}`}
            src={`https://drive.google.com/file/d/${featured.drive_file_id}/preview`}
            className="rounded-lg shadow-2xl"
            style={{ width: 'min(100%, 177.8vh)', height: 'min(56.25vw, calc(100vh - 180px))' }}
            allow="autoplay"
            title={featured.filename}
          />
        )}
      </div>

      {/* Top left — logo + event */}
      <div className="absolute top-8 left-10 flex items-center gap-3.5 text-white">
        <Monogram size={40} color="#fff" />
        <div>
          <div className="display text-[22px] leading-none">
            {event?.name ?? '…'}
          </div>
          <div className="font-mono text-[10px] tracking-[0.18em] opacity-70 mt-1">
            {formatSlideshowDate(event?.event_date ?? null)}
          </div>
        </div>
      </div>

      {/* Top right — live count */}
      <div className="absolute top-8 right-10 text-white text-right">
        <div className="font-mono text-[11px] tracking-[0.18em] opacity-70">● AO VIVO</div>
        <div className="display text-[28px] mt-0.5">
          {total} {total === 1 ? 'momento' : 'momentos'}
        </div>
        <div className="text-[11px] opacity-70">e contando…</div>
      </div>

      {/* Bottom left — current photo info */}
      {featured && (featured.uploader_name || featured.message) && (
        <div className="absolute bottom-8 left-10 text-white max-w-[40vw]">
          {featured.uploader_name && (
            <div className="font-mono text-[10px] tracking-[0.18em] opacity-60 uppercase">
              Por · {featured.uploader_name}
            </div>
          )}
          {featured.message && (
            <div className="display text-[26px] mt-1.5 leading-[1.15]">
              "{featured.message}"
            </div>
          )}
        </div>
      )}

      {/* Bottom right — thumbnail strip */}
      <div className="absolute bottom-8 right-10 flex gap-2">
        {recent.map((u, i) => (
          <div
            key={u.id}
            className={cx(
              'w-16 h-20 rounded-md overflow-hidden bg-white/10 flex-shrink-0',
              i === 0 ? 'opacity-100' : 'opacity-50',
            )}
          >
            {u.drive_thumbnail_url ? (
              <img src={u.drive_thumbnail_url} alt="" className="w-full h-full object-cover" />
            ) : null}
          </div>
        ))}
      </div>

      {/* Bottom center — real QR code */}
      {event && (
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 bg-white/95 rounded-[14px] px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-14 h-14 bg-white rounded-md p-1 flex items-center justify-center">
            <QRCodeSVG
              value={eventUrl}
              size={48}
              level="M"
              bgColor="#ffffff"
              fgColor="#0E0C0A"
              includeMargin={false}
            />
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-ink-2">JUNTE-SE</div>
            <div className="display text-[18px] text-ink">Aponte sua câmera</div>
          </div>
        </div>
      )}
    </div>
  );
}
