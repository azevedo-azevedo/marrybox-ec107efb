import * as React from 'react';
import {
  createFileRoute,
  Link,
  useNavigate,
} from '@tanstack/react-router';
import { Icon } from '@/components/marrybox/Icon';
import { PrimaryButton, MobileShell } from '@/components/marrybox/primitives';
import { cx } from '@/lib/cx';
import { supabase } from '@/integrations/supabase/client';
import { refreshEventThumbnails, deleteUpload } from '@/server/drive.functions';

export const Route = createFileRoute('/app/event/$id/')({
  head: () => ({
    meta: [
      { title: 'Galeria do evento — MarryBox' },
      { name: 'description', content: 'Acompanhe ao vivo as fotos do evento.' },
    ],
  }),
  component: GalleryPage,
});

type Upload = {
  id: string;
  event_id: string;
  filename: string;
  drive_file_id: string | null;
  drive_thumbnail_url: string | null;
  file_type: string;
  file_size: number | null;
  uploader_name: string | null;
  message: string | null;
  created_at: string;
};

type EventRow = { id: string; name: string };

type FilterKey = 'all' | 'photos' | 'videos' | 'favorites';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function timeBucketLabel(d: Date): string {
  const now = new Date();
  const mins = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (mins < 5) return 'Agora há pouco';
  if (mins < 60) return `Há ${mins} minutos`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs === 1 ? 'Última hora' : `Há ${hrs} horas`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? 'Ontem' : `Há ${days} dias`;
}

function bucketKey(iso: string): { key: string; label: string; date: Date } {
  const d = new Date(iso);
  const hour = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours());
  return {
    key: hour.toISOString(),
    label: timeBucketLabel(hour),
    date: hour,
  };
}

function largeThumbnail(url: string): string {
  // Drive thumbnail URLs end with =s<size> — swap for a larger version
  return url.replace(/=s\d+$/, '=s1600');
}

function TrashIcon(size = 18) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function Lightbox({
  upload,
  isFav,
  allUploads,
  onClose,
  onNavigate,
  onToggleFav,
  onDelete,
}: {
  upload: Upload;
  isFav: boolean;
  allUploads: Upload[];
  onClose: () => void;
  onNavigate: (u: Upload) => void;
  onToggleFav: () => void;
  onDelete: (u: Upload) => void;
}) {
  const idx = allUploads.findIndex((u) => u.id === upload.id);
  const hasPrev = idx > 0;
  const hasNext = idx < allUploads.length - 1;
  const isVideo = upload.file_type === 'video';
  const imgSrc = upload.drive_thumbnail_url ? largeThumbnail(upload.drive_thumbnail_url) : null;
  const driveUrl = upload.drive_file_id
    ? `https://drive.google.com/file/d/${upload.drive_file_id}/view`
    : null;
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  // Close on Escape key
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (confirmDelete) { setConfirmDelete(false); return; }
        onClose();
      }
      if (e.key === 'ArrowLeft' && hasPrev && !confirmDelete) onNavigate(allUploads[idx - 1]);
      if (e.key === 'ArrowRight' && hasNext && !confirmDelete) onNavigate(allUploads[idx + 1]);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, hasPrev, hasNext, allUploads, onClose, onNavigate, confirmDelete]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col" onClick={onClose}>
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-4 pt-safe pt-4 pb-3 flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="p-2 text-white/80">
          {Icon.arrowL(20)}
        </button>
        <div className="font-mono text-[10px] text-white/40 tracking-[0.14em]">
          {idx + 1} / {allUploads.length}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onToggleFav}
            className={cx('p-2 transition', isFav ? 'text-accent-ink' : 'text-white/60')}
          >
            {Icon.heart(20)}
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="p-2 text-white/60 hover:text-red-400 transition"
          >
            {TrashIcon(20)}
          </button>
        </div>
      </div>

      {/* Delete confirmation overlay */}
      {confirmDelete && (
        <div
          className="absolute inset-0 z-10 bg-black/70 flex items-center justify-center px-8"
          onClick={(e) => { e.stopPropagation(); setConfirmDelete(false); }}
        >
          <div
            className="bg-[#1a1714] border border-white/10 rounded-[20px] p-6 w-full max-w-[320px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-white text-[17px] font-medium mb-1.5">Excluir mídia?</div>
            <p className="text-white/50 text-[13.5px] leading-[1.5] mb-5">
              O arquivo será removido da galeria e movido para a lixeira do Google Drive. Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 h-11 rounded-full border border-white/20 text-white/70 text-[14px]"
              >
                Cancelar
              </button>
              <button
                onClick={() => { setConfirmDelete(false); onDelete(upload); }}
                className="flex-1 h-11 rounded-full bg-red-500 text-white text-[14px] font-medium"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Media area */}
      <div className="flex-1 flex items-center justify-center relative" onClick={(e) => e.stopPropagation()}>
        {hasPrev && (
          <button
            onClick={() => onNavigate(allUploads[idx - 1])}
            className="absolute left-3 z-10 p-3 text-white/70 bg-black/30 rounded-full"
          >
            {Icon.arrowL(18)}
          </button>
        )}

        {isVideo && upload.drive_file_id ? (
          <div className="w-full flex flex-col items-center gap-3" style={{ maxHeight: 'calc(100vh - 200px)' }}>
            <iframe
              src={`https://drive.google.com/file/d/${upload.drive_file_id}/preview`}
              className="w-full rounded-lg"
              style={{ height: 'min(56.25vw, calc(100vh - 260px))' }}
              allow="autoplay"
              title={upload.filename}
              onClick={(e) => e.stopPropagation()}
            />
            {driveUrl && (
              <a
                href={driveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/50 text-[12px] underline underline-offset-2"
                onClick={(e) => e.stopPropagation()}
              >
                Abrir no Drive
              </a>
            )}
          </div>
        ) : imgSrc ? (
          <img
            src={imgSrc}
            alt={upload.filename}
            className="max-w-full max-h-full object-contain"
            style={{ maxHeight: 'calc(100vh - 200px)' }}
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-white/40">
            {Icon.camera(40)}
            <span className="text-[13px]">Sem pré-visualização</span>
          </div>
        )}

        {hasNext && (
          <button
            onClick={() => onNavigate(allUploads[idx + 1])}
            className="absolute right-3 z-10 p-3 text-white/70 bg-black/30 rounded-full"
          >
            {Icon.arrowR(18)}
          </button>
        )}
      </div>

      {/* Info bar */}
      {(upload.uploader_name || upload.message || upload.filename) && (
        <div
          className="px-5 py-4 flex-shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {upload.uploader_name && (
            <div className="font-mono text-[10px] text-white/50 tracking-[0.14em] uppercase mb-1">
              {upload.uploader_name}
            </div>
          )}
          {upload.message && (
            <div className="text-white text-[15px] leading-[1.5]">"{upload.message}"</div>
          )}
          {!upload.message && upload.filename && (
            <div className="text-white/40 text-[12px] truncate">{upload.filename}</div>
          )}
        </div>
      )}
    </div>
  );
}

function GalleryPage() {
  const nav = useNavigate();
  const { id } = Route.useParams();

  const [event, setEvent] = React.useState<EventRow | null>(null);
  const [uploads, setUploads] = React.useState<Upload[]>([]);
  const [favorites, setFavorites] = React.useState<Set<string>>(new Set());
  const [filter, setFilter] = React.useState<FilterKey>('all');
  const [userId, setUserId] = React.useState<string | null>(null);
  const [lightbox, setLightbox] = React.useState<Upload | null>(null);

  // Resolve current user
  React.useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  // Load event metadata
  React.useEffect(() => {
    supabase
      .from('events')
      .select('id, name')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setEvent(data as EventRow | null));
  }, [id]);

  // Load uploads + subscribe to realtime inserts
  React.useEffect(() => {
    let mounted = true;
    supabase
      .from('uploads')
      .select('*')
      .eq('event_id', id)
      .order('created_at', { ascending: false })
      .then(async ({ data }) => {
        if (!mounted) return;
        if (data) setUploads(data as Upload[]);
        // Refresh Drive thumbnails for uploads that don't have one yet
        const hasMissing = data?.some((u) => u.drive_file_id && !u.drive_thumbnail_url);
        if (hasMissing) {
          try {
            await refreshEventThumbnails({ data: { eventId: id } });
            const { data: refreshed } = await supabase
              .from('uploads')
              .select('*')
              .eq('event_id', id)
              .order('created_at', { ascending: false });
            if (mounted && refreshed) setUploads(refreshed as Upload[]);
          } catch {
            // non-critical — thumbnails just won't show yet
          }
        }
      });

    const channel = supabase
      .channel(`uploads:${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'uploads',
          filter: `event_id=eq.${id}`,
        },
        (payload) => {
          const row = payload.new as Upload;
          setUploads((prev) =>
            prev.some((u) => u.id === row.id) ? prev : [row, ...prev],
          );
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [id]);

  // Load favorites for this user (across all uploads in event)
  React.useEffect(() => {
    if (!userId || uploads.length === 0) return;
    const ids = uploads.map((u) => u.id);
    supabase
      .from('favorites')
      .select('upload_id')
      .eq('user_id', userId)
      .in('upload_id', ids)
      .then(({ data }) => {
        if (data) setFavorites(new Set(data.map((r) => r.upload_id as string)));
      });
  }, [userId, uploads]);

  async function handleDelete(upload: Upload) {
    // Optimistic — remove from list immediately
    setUploads((prev) => prev.filter((u) => u.id !== upload.id));
    setLightbox((prev) => {
      if (!prev || prev.id !== upload.id) return prev;
      // Move to next or close
      const remaining = uploads.filter((u) => u.id !== upload.id);
      const idx = uploads.findIndex((u) => u.id === upload.id);
      return remaining[idx] ?? remaining[idx - 1] ?? null;
    });
    try {
      await deleteUpload({ data: { uploadId: upload.id } });
    } catch {
      // Restore on failure
      setUploads((prev) => [upload, ...prev].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ));
    }
  }

  async function toggleFavorite(uploadId: string) {
    if (!userId) {
      alert('Entre na sua conta para favoritar fotos.');
      return;
    }
    const isFav = favorites.has(uploadId);
    // Optimistic
    setFavorites((prev) => {
      const next = new Set(prev);
      if (isFav) next.delete(uploadId);
      else next.add(uploadId);
      return next;
    });
    if (isFav) {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('upload_id', uploadId);
    } else {
      await supabase
        .from('favorites')
        .insert({ user_id: userId, upload_id: uploadId });
    }
  }

  const photoCount = uploads.filter((u) => u.file_type === 'photo').length;
  const videoCount = uploads.filter((u) => u.file_type === 'video').length;
  const totalBytes = uploads.reduce((s, u) => s + (u.file_size ?? 0), 0);

  const filtered = uploads.filter((u) => {
    if (filter === 'photos') return u.file_type === 'photo';
    if (filter === 'videos') return u.file_type === 'video';
    if (filter === 'favorites') return favorites.has(u.id);
    return true;
  });

  // Group by hour bucket
  const groups = React.useMemo(() => {
    const map = new Map<string, { label: string; date: Date; items: Upload[] }>();
    for (const u of filtered) {
      const b = bucketKey(u.created_at);
      const existing = map.get(b.key);
      if (existing) existing.items.push(u);
      else map.set(b.key, { label: b.label, date: b.date, items: [u] });
    }
    return Array.from(map.values()).sort(
      (a, b) => b.date.getTime() - a.date.getTime(),
    );
  }, [filtered]);

  const filters: { k: FilterKey; t: string }[] = [
    { k: 'all', t: `Tudo · ${uploads.length}` },
    { k: 'photos', t: `Fotos · ${photoCount}` },
    { k: 'videos', t: `Vídeos · ${videoCount}` },
    { k: 'favorites', t: `Favoritas · ${favorites.size}` },
  ];

  return (
    <MobileShell className="overflow-auto">
      <div className="px-6 pt-14 pb-3 flex items-center justify-between">
        <button onClick={() => nav({ to: '/app' })} className="p-1">
          {Icon.arrowL(20)}
        </button>
        <span className="font-mono text-[11px] text-ink-3 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          Ao vivo · sincronizando
        </span>
        <span className="w-7" />
      </div>

      <div className="px-6 pt-2 pb-5">
        <h1 className="display text-[32px] m-0">{event?.name ?? '...'}</h1>
        <div className="flex items-center gap-3.5 mt-1.5 text-[12.5px] text-ink-2">
          <span>{photoCount} fotos</span>
          <span className="w-[3px] h-[3px] rounded-full bg-ink-3" />
          <span>{videoCount} vídeos</span>
          <span className="w-[3px] h-[3px] rounded-full bg-ink-3" />
          <span>~{formatBytes(totalBytes)} no Drive</span>
        </div>
      </div>

      <div className="px-6 pb-4 flex gap-2 overflow-x-auto">
        {filters.map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k)}
            className={cx(
              'px-3.5 py-2 rounded-full text-[12px] whitespace-nowrap flex-shrink-0',
              filter === f.k
                ? 'bg-ink text-bone'
                : 'border border-line-2 text-ink-2',
            )}
          >
            {f.t}
          </button>
        ))}
      </div>

      {groups.length === 0 && (
        <div className="px-6 py-16 text-center">
          <div className="eyebrow mb-2">Galeria vazia</div>
          <p className="text-[14px] text-ink-2">
            Assim que os convidados começarem a enviar fotos, elas aparecem aqui em tempo real.
          </p>
        </div>
      )}

      {groups.map((g) => (
        <React.Fragment key={g.date.toISOString()}>
          <div className="px-6 pt-3 pb-2 flex items-baseline justify-between">
            <span className="eyebrow">{g.label}</span>
            <span className="font-mono text-[10px] text-ink-3">
              {g.date.toLocaleString('pt-BR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <div className="px-6 pb-3 grid grid-cols-3 gap-1">
            {g.items.map((u) => {
              const isVideo = u.file_type === 'video';
              const isFav = favorites.has(u.id);
              return (
                <div key={u.id} className="relative group">
                  <button
                    onClick={() => setLightbox(u)}
                    className="w-full aspect-square rounded-[4px] overflow-hidden bg-line/40 block"
                  >
                    {u.drive_thumbnail_url ? (
                      <img
                        src={u.drive_thumbnail_url}
                        alt={u.filename}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-ink-3">
                        {isVideo ? Icon.video(22) : Icon.camera(22)}
                      </div>
                    )}
                  </button>
                  {isVideo && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded font-mono pointer-events-none">
                      VID
                    </span>
                  )}
                  <button
                    onClick={() => toggleFavorite(u.id)}
                    aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                    className={cx(
                      'absolute bottom-1.5 right-1.5 rounded-full p-[5px] transition',
                      isFav
                        ? 'bg-bone text-accent-ink'
                        : 'bg-black/45 text-white opacity-0 group-hover:opacity-100',
                    )}
                  >
                    {Icon.heart(12)}
                  </button>
                </div>
              );
            })}
          </div>
        </React.Fragment>
      ))}

      <div className="h-24" />

      {/* Lightbox */}
      {lightbox && (
        <Lightbox
          upload={lightbox}
          isFav={favorites.has(lightbox.id)}
          allUploads={filtered}
          onClose={() => setLightbox(null)}
          onNavigate={(u) => setLightbox(u)}
          onToggleFav={() => toggleFavorite(lightbox.id)}
          onDelete={handleDelete}
        />
      )}

      <div className="fixed bottom-7 inset-x-0 flex justify-center pointer-events-none">
        <Link
          to="/app/event/$id/slideshow"
          params={{ id }}
          className="pointer-events-auto"
        >
          <PrimaryButton className="!px-[22px] shadow-cta">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Iniciar slideshow do
            telão
          </PrimaryButton>
        </Link>
      </div>
    </MobileShell>
  );
}
