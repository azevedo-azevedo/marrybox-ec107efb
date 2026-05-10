import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Monogram } from '@/components/marrybox/Logo';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/e/$slug/slideshow')({
  head: () => ({
    meta: [{ title: 'Slideshow · MarryBox' }],
  }),
  component: SlideshowPage,
});

type EventRow = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
};

type UploadRow = {
  id: string;
  drive_thumbnail_url: string | null;
  drive_file_id: string | null;
  uploader_name: string | null;
  message: string | null;
  file_type: string;
  created_at: string;
};

const ROTATE_MS = 5000;

function imgSrc(u: UploadRow): string | null {
  if (u.drive_thumbnail_url) return u.drive_thumbnail_url.replace(/=s\d+$/, '=s1600');
  if (u.drive_file_id) return `https://drive.google.com/thumbnail?id=${u.drive_file_id}&sz=w1600`;
  return null;
}

function SlideshowPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [uploads, setUploads] = React.useState<UploadRow[]>([]);
  const [index, setIndex] = React.useState(0);
  const [newFlash, setNewFlash] = React.useState(false);
  const [shareUrl, setShareUrl] = React.useState('');

  // Load event + uploads
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: ev } = await supabase
        .from('events')
        .select('id, name, slug, is_active')
        .eq('slug', slug)
        .maybeSingle();
      if (cancelled || !ev) return;
      setEvent(ev as EventRow);
      const { data: ups } = await supabase
        .from('uploads')
        .select('id, drive_thumbnail_url, drive_file_id, uploader_name, message, file_type, created_at')
        .eq('event_id', ev.id)
        .eq('file_type', 'photo')
        .order('created_at', { ascending: true });
      if (!cancelled && ups) setUploads(ups as UploadRow[]);
    })();
    return () => { cancelled = true; };
  }, [slug]);

  // Set share URL
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(`${window.location.origin}/e/${slug}`);
    }
  }, [slug]);

  // Realtime new uploads
  React.useEffect(() => {
    if (!event) return;
    const channel = supabase
      .channel(`slideshow-${event.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'uploads', filter: `event_id=eq.${event.id}` },
        (payload) => {
          const row = payload.new as UploadRow;
          if (row.file_type !== 'photo') return;
          setUploads((prev) => (prev.find((p) => p.id === row.id) ? prev : [...prev, row]));
          setNewFlash(true);
          setTimeout(() => setNewFlash(false), 4000);
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [event]);

  // Rotation timer
  React.useEffect(() => {
    if (uploads.length < 2) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % uploads.length);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [uploads.length]);

  // Preload next
  React.useEffect(() => {
    if (uploads.length === 0) return;
    const next = uploads[(index + 1) % uploads.length];
    const src = next && imgSrc(next);
    if (src) {
      const img = new Image();
      img.src = src;
    }
  }, [index, uploads]);

  // ESC to exit
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        nav({ to: '/e/$slug', params: { slug } });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav, slug]);

  // Try entering fullscreen on mount (best-effort, browsers may block)
  React.useEffect(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const current = uploads[index];
  const thumbs = React.useMemo(() => {
    return [...uploads].slice(-5).reverse();
  }, [uploads]);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#0E0C0A] text-white overflow-hidden font-sans">
      {/* 16:9 stage */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full h-full" style={{ aspectRatio: '16 / 9' }}>
          {uploads.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="font-mono text-[12px] tracking-[0.2em] text-white/50 mb-3">
                  AGUARDANDO MOMENTOS…
                </div>
                <div className="text-[18px] text-white/80">
                  Mostre o QR Code aos convidados.
                </div>
              </div>
            </div>
          )}

          {uploads.map((u, i) => {
            const src = imgSrc(u);
            if (!src) return null;
            return (
              <img
                key={u.id}
                src={src}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-opacity"
                style={{
                  opacity: i === index ? 1 : 0,
                  transitionDuration: '800ms',
                }}
              />
            );
          })}

          {/* Vignette */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black/70" />
        </div>
      </div>

      {/* Top-left: Monogram */}
      <div className="absolute top-8 left-8 z-10 flex items-center gap-3">
        <Monogram size={48} />
        {event && (
          <div className="font-mono text-[11px] tracking-[0.22em] text-white/70 uppercase">
            {event.name}
          </div>
        )}
      </div>

      {/* Top-right: counter */}
      <div className="absolute top-8 right-8 z-10 text-right">
        <div className="font-mono text-[10px] tracking-[0.2em] text-white/50">MOMENTOS</div>
        <div className="font-serif text-[40px] leading-none mt-1">{uploads.length}</div>
      </div>

      {/* New photo flash */}
      {newFlash && (
        <div className="absolute top-24 right-8 z-20 bg-white text-black px-4 py-2 rounded-full font-mono text-[11px] tracking-[0.18em] animate-[fade-in_0.3s_ease-out] shadow-xl">
          NOVA FOTO! 📸
        </div>
      )}

      {/* Bottom-left: uploader info */}
      {current && (current.uploader_name || current.message) && (
        <div className="absolute bottom-10 left-10 z-10 max-w-[40%]">
          {current.uploader_name && (
            <div className="font-mono text-[11px] tracking-[0.2em] text-white/60 mb-2">
              ENVIADO POR
            </div>
          )}
          {current.uploader_name && (
            <div className="font-serif text-[34px] leading-tight">{current.uploader_name}</div>
          )}
          {current.message && (
            <div className="text-[16px] text-white/85 mt-3 leading-snug italic">
              "{current.message}"
            </div>
          )}
        </div>
      )}

      {/* Bottom-center: QR widget */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
        <div className="bg-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-2xl">
          {shareUrl && (
            <QRCodeSVG value={shareUrl} size={88} bgColor="#ffffff" fgColor="#0E0C0A" level="M" />
          )}
          <div className="text-black">
            <div className="font-mono text-[9px] tracking-[0.2em] text-black/50">PARTICIPE</div>
            <div className="font-serif text-[18px] leading-tight mt-1">
              Aponte a câmera<br />e envie sua foto
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-right: thumbnails */}
      {thumbs.length > 0 && (
        <div className="absolute bottom-10 right-10 z-10 flex gap-2">
          {thumbs.map((t) => {
            const src = imgSrc(t);
            return (
              <div
                key={t.id}
                className="w-16 h-16 rounded-md overflow-hidden border border-white/20 bg-white/5"
              >
                {src ? (
                  <img src={src} alt="" className="w-full h-full object-cover" />
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* ESC hint */}
      <button
        onClick={() => {
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          nav({ to: '/e/$slug', params: { slug } });
        }}
        className="absolute top-8 left-1/2 -translate-x-1/2 z-10 font-mono text-[10px] tracking-[0.2em] text-white/40 hover:text-white/80 transition"
      >
        ESC PARA SAIR
      </button>
    </div>
  );
}
