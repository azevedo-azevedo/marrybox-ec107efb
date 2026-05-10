import * as React from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { Icon } from "@/components/marrybox/Icon";
import { PrimaryButton, TextField, Toggle, MobileShell } from "@/components/marrybox/primitives";
import { createEvent } from "@/server/events.functions";

function slugPreview(input: string) {
  return (
    input
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, "-")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "evento"
  );
}

export const Route = createFileRoute("/app/new")({
  head: () => ({
    meta: [
      { title: "Novo evento — MarryBox" },
      { name: "description", content: "Crie o evento de casamento e gere o QR Code." },
    ],
  }),
  component: CreateEventPage,
});

function CreateEventPage() {
  const nav = useNavigate();
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [dateStr, setDateStr] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [opts, setOpts] = React.useState({
    videos: true,
    namedMessages: false,
    publicGallery: false,
  });

  const trimmedName = name.trim();
  const trimmedLocation = location.trim();
  const isValid = trimmedName.length > 0 && dateStr.trim().length > 0 && trimmedLocation.length > 0;

  const previewSlug = trimmedName ? slugPreview(trimmedName) : "nome-do-casal";
  const driveFolderLabel = React.useMemo(() => {
    const base = trimmedName || "Nome do casal";
    if (!dateStr) return `MarryBox / ${base}`;
    const [y, m, d] = dateStr.split("-").map(Number);
    const formatted = new Date(y, m - 1, d).toLocaleDateString("pt-BR");
    return `MarryBox / ${base} — ${formatted}`;
  }, [trimmedName, dateStr]);

  return (
    <MobileShell className="px-6 pt-14 pb-8">
      <div className="flex items-center justify-between">
        <button onClick={() => router.history.back()} className="p-1 text-ink">
          {Icon.close(20)}
        </button>
        <span className="font-mono text-[11px] text-ink-3">Novo evento</span>
        <span className="w-7" />
      </div>

      <div className="mt-8">
        <div className="eyebrow mb-2.5">Detalhes</div>
        <h1 className="display text-[36px] m-0 leading-[1.05]">
          Sobre o<br />
          casamento de vocês.
        </h1>
      </div>

      <div className="mt-8 flex flex-col gap-4">
        <TextField label="Nome do casal" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField
          label="Data do evento"
          type="date"
          value={dateStr}
          onChange={(e) => setDateStr(e.target.value)}
        />
        <TextField label="Local" value={location} onChange={(e) => setLocation(e.target.value)} />

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-medium text-ink-2">
            URL do evento <span className="text-ink-3 font-normal">· editável</span>
          </label>
          <div className="flex items-center h-[52px] px-4 rounded-[14px] bg-surface border border-line">
            <span className="font-mono text-[13.5px] text-ink-3">marrybox.app/</span>
            <span className="font-mono text-[13.5px] text-ink font-medium">{previewSlug}</span>
            <span className="ml-auto text-success">{Icon.check(16)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-medium text-ink-2">Pasta no Google Drive</label>
          <div className="flex items-center gap-3 h-[52px] px-4 rounded-[14px] bg-surface border border-line">
            {Icon.drive(16)}
            <span className="text-[14px] truncate">{driveFolderLabel}</span>
            <span className="ml-auto text-success">{Icon.check(16)}</span>
          </div>
        </div>
      </div>

      <div className="mt-7">
        <div className="eyebrow mb-3">Opções</div>
        {(
          [
            { k: "videos", t: "Permitir vídeos", d: "Convidados podem gravar até 60s" },
            {
              k: "namedMessages",
              t: "Recados com nome",
              d: "Quem enviou cada foto",
            },
            {
              k: "publicGallery",
              t: "Galeria pública",
              d: "Convidados podem ver as fotos",
            },
          ] as const
        ).map((o) => (
          <div key={o.k} className="flex items-center py-3.5 border-t border-line">
            <div className="flex-1">
              <div className="text-[14px] font-medium">{o.t}</div>
              <div className="text-[12.5px] text-ink-2 mt-0.5">{o.d}</div>
            </div>
            <Toggle on={opts[o.k]} onChange={(v) => setOpts((s) => ({ ...s, [o.k]: v }))} />
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-4 text-[13px] text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="flex-1" />
      <PrimaryButton
        block
        className="mt-8 !h-14"
        disabled={submitting || !isValid}
        onClick={async () => {
          setError(null);
          if (!trimmedName) return setError("Informe o nome do casal.");
          if (!dateStr.trim()) return setError("Informe a data do evento.");
          if (!trimmedLocation) return setError("Informe o local do evento.");
          setSubmitting(true);
          try {
            const ev = await createEvent({
              data: {
                name: trimmedName,
                event_date: dateStr,
                location: trimmedLocation,
                allow_videos: opts.videos,
                allow_messages: opts.namedMessages,
              },
            });
            nav({ to: "/app/event/$id/qr", params: { id: ev.id } });
          } catch (e) {
            console.error(e);
            setError(e instanceof Error ? e.message : "Falha ao criar evento");
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {submitting ? "Criando…" : "Criar evento e gerar QR Code"} {Icon.arrowR(14)}
      </PrimaryButton>
    </MobileShell>
  );
}
