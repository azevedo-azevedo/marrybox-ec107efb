import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Icon } from '@/components/marrybox/Icon';
import { MobileShell } from '@/components/marrybox/primitives';
import { setCaptured } from '@/lib/capture-store';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/e/$slug/capture')({
  head: () => ({ meta: [{ title: 'Câmera — MarryBox' }] }),
  component: GuestCapturePage,
});

function GuestCapturePage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const photoInput = React.useRef<HTMLInputElement>(null);
  const videoInput = React.useRef<HTMLInputElement>(null);
  const [allowVideos, setAllowVideos] = React.useState(true);

  React.useEffect(() => {
    supabase
      .from('events')
      .select('allow_videos')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setAllowVideos(data.allow_videos);
      });
  }, [slug]);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setCaptured(f);
    nav({ to: '/e/$slug/preview', params: { slug } });
  }

  return (
    <MobileShell dark className="px-6 pt-14 pb-10">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-white/60 tracking-[0.18em]">CAPTURAR</span>
        <span className="font-mono text-[10px] text-white/40 tracking-[0.18em]">
          MARRYBOX
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-[110px] h-[110px] rounded-full bg-white/10 flex items-center justify-center text-white">
          {Icon.camera(46)}
        </div>
        <h1 className="display text-[34px] m-0 leading-[1.05] text-white">
          Toque para abrir<br />
          <em className="italic">a câmera.</em>
        </h1>
        <p className="text-[13.5px] text-white/60 px-6 leading-[1.55]">
          A câmera nativa do seu celular vai abrir em tela cheia. Sem app, sem login.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => photoInput.current?.click()}
          className="w-full h-[60px] rounded-full bg-white text-d-bg text-[16px] font-medium flex items-center justify-center gap-2"
        >
          {Icon.camera(18)} Tirar uma foto
        </button>
        {allowVideos && (
          <button
            onClick={() => videoInput.current?.click()}
            className="w-full h-[54px] rounded-full bg-white/10 border border-white/15 text-white text-[15px] font-medium"
          >
            Gravar um vídeo curto
          </button>
        )}
      </div>

      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={videoInput}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
    </MobileShell>
  );
}
