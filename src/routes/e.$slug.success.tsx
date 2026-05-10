import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Icon } from "@/components/marrybox/Icon";
import { PrimaryButton, GhostButton, MobileShell } from "@/components/marrybox/primitives";
import { getLastCount } from "@/lib/capture-store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/e/$slug/success")({
  head: () => ({ meta: [{ title: "Enviado! — MarryBox" }] }),
  component: GuestSuccessPage,
});

function GuestSuccessPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const count = getLastCount();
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
        Voltar ao início
      </GhostButton>
    </MobileShell>
  );
}
