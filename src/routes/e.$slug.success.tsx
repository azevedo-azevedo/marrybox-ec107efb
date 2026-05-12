import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/marrybox/Icon";
import { PrimaryButton, GhostButton, MobileShell } from "@/components/marrybox/primitives";
import { getLastCount, getLastFile } from "@/lib/capture-store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/e/$slug/success")({
  head: () => ({ meta: [{ title: "Enviado! — MarryBox" }] }),
  component: GuestSuccessPage,
});

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function GuestSuccessPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const count = getLastCount();
  const lastFile = getLastFile();
  const counterLabel = count != null ? `Enviado · ${String(count).padStart(2, "0")}` : "Enviado";
  const [eventName, setEventName] = React.useState<string | null>(null);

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

  return (
    <MobileShell className="px-6 pt-14 pb-8 items-center text-center">
      <div className="flex-1 flex flex-col items-center justify-center gap-7">
        <div className="relative w-[120px] h-[120px]">
          <div className="absolute inset-0 rounded-full bg-accent-bg" />
          <div className="absolute inset-[18px] rounded-full border border-accent-ink flex items-center justify-center text-accent-ink">
            {Icon.check(38)}
          </div>
          <div className="absolute top-1.5 right-2 text-accent-ink">{Icon.spark(14)}</div>
        </div>
        <div>
          <div className="eyebrow mb-2.5">{counterLabel}</div>
          <h1 className="display text-[38px] m-0 leading-[1.05]">
            Mais um momento
            <br />
            <em className="italic">eternizado.</em>
          </h1>
          <p className="text-[14.5px] text-ink-2 mt-3.5 px-5 leading-[1.55]">
            {eventName
              ? `Sua foto já está no álbum digital de ${eventName}. Obrigado por fazer parte.`
              : "Sua foto já está no álbum digital dos noivos. Obrigado por fazer parte."}
          </p>
          {lastFile && (
            <div className="mt-5 flex items-center gap-2.5 px-4 py-3 bg-surface border border-line rounded-[12px]">
              <div className="w-8 h-8 rounded-md bg-line/60 flex items-center justify-center flex-shrink-0">
                {Icon.camera(14)}
              </div>
              <div className="text-left min-w-0">
                <div className="text-[12.5px] text-ink truncate max-w-[180px]">{lastFile.name}</div>
                <div className="text-[11px] text-ink-3">{formatBytes(lastFile.size)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
      <PrimaryButton
        block
        className="!h-14"
        onClick={() => nav({ to: "/e/$slug/capture", params: { slug } })}
      >
        {Icon.camera(18)} Tirar mais uma
      </PrimaryButton>
      <GhostButton block className="mt-1" onClick={() => nav({ to: "/e/$slug", params: { slug } })}>
        Ver álbum dos noivos
      </GhostButton>
    </MobileShell>
  );
}
