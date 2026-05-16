import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/marrybox/Icon";
import { PrimaryButton, GhostButton, MobileShell } from "@/components/marrybox/primitives";
import { getLastCount, getLastFile, getLastDownloadUrl, clearLastDownloadUrl } from "@/lib/capture-store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/e/$slug/success")({
  head: () => ({ meta: [{ title: "Enviado! — MarryBox" }] }),
  component: GuestSuccessPage,
});

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const isIOS =
  typeof navigator !== "undefined" &&
  /iPad|iPhone|iPod/.test(navigator.userAgent);

function GuestSuccessPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const count = getLastCount();
  const lastFile = getLastFile();
  const downloadUrl = getLastDownloadUrl();
  const counterLabel = count != null ? `Enviado · ${String(count).padStart(2, "0")}` : "Enviado";
  const [eventName, setEventName] = React.useState<string | null>(null);
  const [iosHint, setIosHint] = React.useState(false);

  React.useEffect(() => {
    supabase
      .from("events")
      .select("name")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setEventName(data.name);
      });
  }, [slug]);

  function handleSave() {
    if (!downloadUrl || !lastFile) return;

    if (isIOS) {
      // iOS Safari: open in new tab — user long-presses to save to Camera Roll
      window.open(downloadUrl, "_blank");
      setIosHint(true);
    } else {
      // Android / Desktop: trigger download
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = lastFile.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      clearLastDownloadUrl();
    }
  }

  const canSave = !!downloadUrl && !!lastFile && !lastFile.isVideo;
  const showPreview = canSave;

  return (
    <MobileShell className="px-6 pt-14 pb-8 items-center text-center">
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        {/* Photo preview */}
        {showPreview && downloadUrl ? (
          <div className="w-[160px] h-[160px] rounded-[18px] overflow-hidden bg-line/40 relative shadow-soft">
            <img
              src={downloadUrl}
              alt="Foto enviada"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 flex items-end justify-end p-2">
              <div className="w-7 h-7 rounded-full bg-bone border border-accent-ink flex items-center justify-center text-accent-ink">
                {Icon.check(13)}
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-[120px] h-[120px]">
            <div className="absolute inset-0 rounded-full bg-accent-bg" />
            <div className="absolute inset-[18px] rounded-full border border-accent-ink flex items-center justify-center text-accent-ink">
              {Icon.check(38)}
            </div>
            <div className="absolute top-1.5 right-2 text-accent-ink">{Icon.spark(14)}</div>
          </div>
        )}

        <div>
          <div className="eyebrow mb-2.5">{counterLabel}</div>
          <h1 className="display text-[38px] m-0 leading-[1.05]">
            Mais um momento
            <br />
            <em className="italic">eternizado.</em>
          </h1>
          <p className="text-[14.5px] text-ink-2 mt-3.5 px-5 leading-[1.55]">
            {eventName
              ? `Sua foto já está no álbum de ${eventName}. Obrigado por fazer parte.`
              : "Sua foto já está no álbum digital dos noivos. Obrigado por fazer parte."}
          </p>

          {/* File chip */}
          {lastFile && (
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-2.5 bg-surface border border-line rounded-[10px]">
              <div className="w-6 h-6 rounded flex items-center justify-center text-ink-3">
                {lastFile.isVideo ? Icon.video(12) : Icon.camera(12)}
              </div>
              <div className="text-left min-w-0">
                <div className="text-[12px] text-ink truncate max-w-[160px]">{lastFile.name}</div>
                <div className="text-[10.5px] text-ink-3">{formatBytes(lastFile.size)}</div>
              </div>
            </div>
          )}

          {/* iOS hint after opening */}
          {iosHint && (
            <p className="mt-3 text-[12px] text-ink-3 px-4">
              Toque e segure na imagem aberta e escolha <strong>"Salvar imagem"</strong> para guardar na galeria.
            </p>
          )}
        </div>
      </div>

      {/* Save to gallery button — only for photos */}
      {canSave && (
        <button
          onClick={handleSave}
          className="w-full h-[52px] rounded-full border border-line flex items-center justify-center gap-2 text-[15px] text-ink mb-2"
        >
          {Icon.download(16)} Salvar na galeria
        </button>
      )}

      <PrimaryButton
        block
        className="!h-14"
        onClick={() => nav({ to: "/e/$slug/capture", params: { slug } })}
      >
        {Icon.camera(18)} Tirar mais uma
      </PrimaryButton>
      <GhostButton
        block
        className="mt-1"
        onClick={() => nav({ to: "/e/$slug", params: { slug } })}
      >
        Ver álbum dos noivos
      </GhostButton>
    </MobileShell>
  );
}
