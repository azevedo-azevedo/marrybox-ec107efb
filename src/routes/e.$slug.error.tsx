import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PrimaryButton, GhostButton, MobileShell } from '@/components/marrybox/primitives';
import { clearCaptured, getCaptured, setLastCount, uploadCapture } from '@/lib/capture-store';

export const Route = createFileRoute('/e/$slug/error')({
  head: () => ({ meta: [{ title: 'Sem conexão — MarryBox' }] }),
  component: GuestErrorPage,
});

function GuestErrorPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const captured = getCaptured();
  const [retrying, setRetrying] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);

  async function retry() {
    if (!captured) {
      nav({ to: '/e/$slug/capture', params: { slug } });
      return;
    }
    setRetrying(true);
    try {
      const r = await uploadCapture({
        slug,
        file: captured.file,
        onAttempt: (n) => setAttempt(n),
      });
      setLastCount(r.count);
      clearCaptured();
      nav({ to: '/e/$slug/success', params: { slug } });
    } catch (e) {
      console.error('[error-page] retry failed', e);
    } finally {
      setRetrying(false);
    }
  }

  const sizeLabel = captured ? `${(captured.file.size / (1024 * 1024)).toFixed(1)} MB` : '—';
  const fileLabel = captured?.file.name ?? 'Arquivo capturado';

  return (
    <MobileShell className="px-6 pt-14 pb-8">
      <div className="flex-1 flex flex-col justify-center">
        <div className="eyebrow !text-danger mb-3">SEM CONEXÃO ESTÁVEL</div>
        <h1 className="display text-[38px] m-0 leading-[1.05]">
          Sua foto está<br /><em className="italic">na fila.</em>
        </h1>
        <p className="text-[14.5px] text-ink-2 mt-4 leading-[1.55]">
          O Wi-Fi do salão está congestionado. Toque em "Tentar enviar agora" — vamos repetir
          com intervalos de 1, 2, 4 e 8 segundos até dar certo.
        </p>

        <div className="mt-7 bg-surface border border-line rounded-[18px] p-4">
          <div className="flex items-center gap-3">
            <span
              className="w-1.5 h-1.5 rounded-full bg-danger"
              style={{ boxShadow: '0 0 0 4px oklch(0.58 0.18 30 / 0.18)' }}
            />
            <span className="font-mono text-[11px] tracking-[0.14em] text-ink-2">
              {retrying ? `TENTANDO · ATTEMPT ${attempt}` : '1 NA FILA · AGUARDANDO'}
            </span>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[12.5px]">
              <span className="font-mono truncate max-w-[60%]">{fileLabel}</span>
              <span className="text-ink-3">{sizeLabel}</span>
            </div>
            <div className="h-0.5 bg-line mt-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-ink transition-all"
                style={{ width: retrying ? '60%' : '0%' }}
              />
            </div>
          </div>
        </div>
      </div>

      <PrimaryButton block className="!h-14" onClick={retry} disabled={retrying || !captured}>
        {retrying ? 'Tentando…' : 'Tentar enviar agora'}
      </PrimaryButton>
      <GhostButton block className="mt-1" onClick={() => nav({ to: '/e/$slug/capture', params: { slug } })}>
        Continuar tirando fotos
      </GhostButton>
    </MobileShell>
  );
}
