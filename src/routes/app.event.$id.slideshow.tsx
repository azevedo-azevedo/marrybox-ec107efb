import { createFileRoute } from '@tanstack/react-router';
import { Monogram } from '@/components/marrybox/Logo';
import { ImgPlaceholder } from '@/components/marrybox/primitives';
import { FauxQR } from '@/components/marrybox/FauxQR';
import { COUPLE } from '@/lib/marrybox-data';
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

function SlideshowPage() {
  return (
    <div className="h-screen w-screen relative overflow-hidden bg-d-bg text-d-ink">
      <ImgPlaceholder dark label="FOTO EM DESTAQUE · TELÃO 16:9" className="!absolute !inset-0 !rounded-none" />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)' }} />

      <div className="absolute top-8 left-10 flex items-center gap-3.5 text-white">
        <Monogram size={40} color="#fff" />
        <div>
          <div className="display text-[22px] leading-none">{COUPLE.a} & {COUPLE.b}</div>
          <div className="font-mono text-[10px] tracking-[0.18em] opacity-70 mt-1">24 DE MAIO DE 2026</div>
        </div>
      </div>

      <div className="absolute top-8 right-10 text-white text-right">
        <div className="font-mono text-[11px] tracking-[0.18em] opacity-70">● AO VIVO</div>
        <div className="display text-[28px] mt-0.5">247 momentos</div>
        <div className="text-[11px] opacity-70">e contando…</div>
      </div>

      <div className="absolute bottom-8 left-10 text-white">
        <div className="font-mono text-[10px] tracking-[0.18em] opacity-60">POR · TIA LÚCIA</div>
        <div className="display text-[26px] mt-1.5">"Que noite, gente!"</div>
      </div>

      <div className="absolute bottom-8 right-10 flex gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <ImgPlaceholder
            key={i}
            dark
            className={cx('!w-16 !h-20 !rounded-md', i === 5 ? 'opacity-100' : 'opacity-50')}
          />
        ))}
      </div>

      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 bg-white/95 rounded-[14px] px-3.5 py-2.5 flex items-center gap-3">
        <div className="w-14 h-14 bg-white rounded-md p-1"><FauxQR size={48} withLogo={false} /></div>
        <div>
          <div className="font-mono text-[10px] tracking-[0.16em] text-ink-2">JUNTE-SE</div>
          <div className="display text-[18px] text-ink">Aponte sua câmera</div>
        </div>
      </div>
    </div>
  );
}
