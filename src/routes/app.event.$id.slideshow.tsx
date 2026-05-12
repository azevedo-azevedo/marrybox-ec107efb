import * as React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Monogram } from '@/components/marrybox/Logo';
import { supabase } from '@/integrations/supabase/client';
import { cx } from '@/lib/cx';
import { getGoogleAccessToken } from '@/server/drive.functions';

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

const PHOTO_DURATION_MS = 8000;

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
  const [googleToken, setGoogleToken] = React.useState<string | null>(null);
  const [videoBlobUrls, setVideoBlobUrls] = React.useState<Map<string, string>>(new Map());
  const [loadingVideo, setLoadingVideo] = React.useState(false);
  const blobUrlsRef = React.useRef<string[]>([]);
  const photoTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Get Google access token for video playback
  React.useEffect(() => {
    getGoogleAccessToken().then(({ accessToken }) => {
      setGoogleToken(accessToken);
    }).catch(() => {});
  }, []);

  // Cleanup blob URLs on unmount
  React.useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const allMedia = uploads.filter(
    (u) => u.drive_thumbnail_url || (u.file_type === 'video' && u.drive_file_id),
  );
  const featured = allMedia[featuredIdx % Math.max(allMedia.length, 1)] ?? null;
  const isVideo = featured?.file_type === 'video';
  const recent = uploads.slice(0, 5);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const eventUrl = event ? `${origin}/e/${event.slug}` : '';
  const total = uploads.length;

  function advance() {
    if (allMedia.length < 2) return;
    setFeaturedIdx((i) => (i + 1) % allMedia.length);
  }

  // Photo auto-advance timer
  React.useEffect(() => {
    if (isVideo || allMedia.length < 2) return;
    photoTimerRef.current = setTimeout(advance, PHOTO_DURATION_MS);
    return () => {
      if (photoTimerRef.current) clearTimeout(photoTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featuredIdx, isVideo, allMedia.length]);

  // Fetch video as Blob URL when featured changes to a video
  React.useEffect(() => {
    if (!isVideo || !featured?.drive_file_id || !googleToken) return;
    const fileId = featured.drive_file_id;
    if (videoBlobUrls.has(fileId)) return;

    setLoadingVideo(true);
    fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${googleToken}` },
    })
      .then((res) => (res.ok ? res.blob() : Promise.reject(res.status)))
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        blobUrlsRef.current.push(url);
        setVideoBlobUrls((prev) => new Map(prev).set(fileId, url));
      })
      .catch(() => {
        // If video fetch fails, advance to next slide
        setTimeout(advance, 500);
      })
      .finally(() => setLoadingVideo(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featured?.id, googleToken]);

  const videoSrc =
    isVideo && featured?.drive_file_id
      ? (videoBlobUrls.get(featured.drive_file_id) ?? null)
      : null;

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#0E0C0A] text-white">
      {/* Blurred background */}
      {featured?.drive_thumbnail_url && (
        <div
          className="absolute inset-0"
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

      {/* Gradient overlays */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.8) 100%)' }}
      />

      {/* Centered featured media */}
      <div className="absolute inset-0 flex items-center justify-center px-4">
        {isVideo ? (
          videoSrc ? (
            <video
              key={featured?.id}
              src={videoSrc}
              autoPlay
              muted
              playsInline
              className="max-w-full object-contain rounded-lg shadow-2xl"
              style={{ maxHeight: 'calc(100vh - 180px)' }}
              onEnded={advance}
              onError={advance}
            />
          ) : (
            <div className="flex items-center gap-3 text-white/50">
              {loadingVideo ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white/60 rounded-full animate-spin" />
                  <span className="text-[14px]">Carregando vídeo…</span>
                </>
              ) : (
                <span className="text-[14px]">Sem pré-visualização</span>
              )}
            </div>
          )
        ) : featured?.drive_thumbnail_url ? (
          <img
            key={featured.id}
            src={featured.drive_thumbnail_url.replace(/=s\d+$/, '=s1600')}
            alt=""
            className="max-w-full object-contain rounded-lg shadow-2xl"
            style={{ maxHeight: 'calc(100vh - 180px)' }}
          />
        ) : null}
      </div>

      {/* Top left — logo + event */}
      <div className="absolute top-8 left-10 flex items-center gap-3.5 text-white z-10">
        <Monogram size={40} color="#fff" />
        <div>
          <div className="display text-[22px] leading-none">{event?.name ?? '…'}</div>
          <div className="font-mono text-[10px] tracking-[0.18em] opacity-70 mt-1">
            {formatSlideshowDate(event?.event_date ?? null)}
          </div>
        </div>
      </div>

      {/* Top right — live count */}
      <div className="absolute top-8 right-10 text-white text-right z-10">
        <div className="font-mono text-[11px] tracking-[0.18em] opacity-70">● AO VIVO</div>
        <div className="display text-[28px] mt-0.5">
          {total} {total === 1 ? 'momento' : 'momentos'}
        </div>
        <div className="text-[11px] opacity-70">e contando…</div>
      </div>

      {/* Bottom left — uploader info */}
      {featured && (featured.uploader_name || featured.message) && (
        <div className="absolute bottom-8 left-10 text-white max-w-[40vw] z-10">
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
      <div className={cx('absolute bottom-8 right-10 flex gap-2 z-10', recent.length === 0 && 'hidden')}>
        {recent.map((u, i) => (
          <div
            key={u.id}
            className={cx(
              'w-16 h-20 rounded-md overflow-hidden bg-white/10 flex-shrink-0',
              i === 0 ? 'opacity-100' : 'opacity-50',
            )}
          >
            {u.drive_thumbnail_url && (
              <img src={u.drive_thumbnail_url} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        ))}
      </div>

      {/* Bottom center — QR code */}
      {event && (
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 bg-white/95 rounded-[14px] px-3.5 py-2.5 flex items-center gap-3 z-10">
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
