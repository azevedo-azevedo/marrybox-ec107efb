import * as React from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { Icon } from "@/components/marrybox/Icon";
import { MobileShell } from "@/components/marrybox/primitives";
import { clearCaptured, getCaptured, setLastCount, setLastFile, setLastDownloadUrl, uploadCapture } from "@/lib/capture-store";
import { cx } from "@/lib/cx";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/e/$slug/preview")({
  head: () => ({ meta: [{ title: "Prévia — MarryBox" }] }),
  component: GuestPreviewPage,
});

type FilterId = "original" | "vintage" | "bw" | "bright" | "frame";

const BASE_FILTERS: { id: FilterId; label: string; css: string }[] = [
  { id: "original", label: "Original", css: "none" },
  {
    id: "vintage",
    label: "Vintage",
    css: "sepia(0.5) contrast(1.1) brightness(1.05) saturate(0.8)",
  },
  { id: "bw", label: "P&B", css: "grayscale(1) contrast(1.2)" },
  { id: "bright", label: "Brilho", css: "brightness(1.15) saturate(1.2) contrast(1.05)" },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Render the source image to a canvas with the chosen CSS filter and optional frame overlay.
async function renderFilteredJpeg(
  img: HTMLImageElement,
  cssFilter: string,
  frameUrl?: string | null,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const MAX_EDGE = 2400;
  const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.filter = cssFilter || "none";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  if (frameUrl) {
    ctx.filter = "none";
    try {
      const frameImg = await loadImage(frameUrl);
      ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
    } catch {
      // Frame load failed — continue without overlay
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.88);
  });
}

function GuestPreviewPage() {
  const { slug } = Route.useParams();
  const nav = useNavigate();
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [attemptInfo, setAttemptInfo] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<FilterId>("original");
  const [imgEl, setImgEl] = React.useState<HTMLImageElement | null>(null);
  const [eventName, setEventName] = React.useState<string | null>(null);
  const [allowMessages, setAllowMessages] = React.useState(false);
  const [frameUrl, setFrameUrl] = React.useState<string | null>(null);
  const captured = getCaptured();

  React.useEffect(() => {
    if (!captured) nav({ to: "/e/$slug/capture", params: { slug } });
  }, [captured, nav, slug]);

  React.useEffect(() => {
    supabase
      .from("events")
      .select("name, allow_messages, frame_url")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setEventName(data.name);
          setAllowMessages(data.allow_messages);
          setFrameUrl(data.frame_url ?? null);
        }
      });
  }, [slug]);

  // Preload an HTMLImageElement we can later draw to the export canvas.
  React.useEffect(() => {
    if (!captured || captured.isVideo) return;
    const im = new Image();
    im.onload = () => setImgEl(im);
    im.src = captured.previewUrl;
  }, [captured]);

  if (!captured) return null;

  const FILTERS = frameUrl
    ? [...BASE_FILTERS, { id: "frame" as FilterId, label: "Moldura", css: "none" }]
    : BASE_FILTERS;

  const activeFilter = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];

  async function send() {
    if (!captured) return;
    setSending(true);
    setAttemptInfo(null);
    try {
      // Photos: re-encode through canvas with the chosen filter (client-side).
      // Videos: send the raw file unchanged.
      let fileToSend: File = captured.file;
      if (!captured.isVideo && imgEl) {
        const applyFrame = filter === "frame" ? frameUrl : null;
        const blob = await renderFilteredJpeg(imgEl, activeFilter.css, applyFrame);
        const baseName = captured.file.name.replace(/\.[^.]+$/, "") || "foto";
        fileToSend = new File([blob], `${baseName}-${filter}.jpg`, { type: "image/jpeg" });
      }

      const r = await uploadCapture({
        slug,
        file: fileToSend,
        uploaderName: name.trim(),
        message: allowMessages ? message.trim() : undefined,
        onAttempt: (n, err) => {
          if (err) setAttemptInfo(`Tentativa ${n}…`);
        },
      });
      setLastCount(r.count);
      setLastFile({ name: fileToSend.name, size: fileToSend.size, isVideo: captured.isVideo });
      // Create a download URL from the processed file before clearing memory.
      setLastDownloadUrl(URL.createObjectURL(fileToSend));
      // clearCaptured must come last — clearing it triggers a re-render that
      // would redirect to /capture if we haven't navigated yet.
      clearCaptured();
      nav({ to: "/e/$slug/success", params: { slug } });
    } catch (e) {
      console.error("[preview] upload failed", e);
      setSending(false);
      nav({ to: "/e/$slug/error", params: { slug } });
    }
  }

  return (
    <MobileShell dark className="px-0">
      <div className="px-5 pt-14 pb-4 flex items-center justify-between">
        <button
          onClick={() => {
            clearCaptured();
            router.history.back();
          }}
          className="bg-white/10 px-3.5 py-2 rounded-full text-white text-[13px]"
        >
          Refazer
        </button>
        <span className="font-mono text-[10px] text-white/60 tracking-[0.18em]">PRÉVIA</span>
        <span className="w-[70px]" />
      </div>

      <div className="flex-1 px-5 flex items-center justify-center">
        <div className="w-full aspect-[3/4] rounded-[18px] overflow-hidden bg-black/40 flex items-center justify-center">
          {captured.isVideo ? (
            <video
              src={captured.previewUrl}
              controls
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="relative w-full h-full">
              <img
                src={captured.previewUrl}
                alt="Prévia da foto capturada"
                className="w-full h-full object-cover transition-[filter] duration-200"
                style={{ filter: filter === "frame" ? "none" : activeFilter.css }}
              />
              {filter === "frame" && frameUrl && (
                <img
                  src={frameUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filter thumbnails — only for photos */}
      {!captured.isVideo && (
        <div className="px-5 pt-4">
          <div className="flex gap-3 overflow-x-auto -mx-1 px-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cx(
                  "flex-shrink-0 flex flex-col items-center gap-1.5 transition",
                  filter === f.id ? "opacity-100" : "opacity-60 hover:opacity-90",
                )}
              >
                <div
                  className={cx(
                    "w-16 h-16 rounded-xl overflow-hidden border-2 transition relative",
                    filter === f.id ? "border-white" : "border-white/20",
                  )}
                >
                  <img
                    src={captured.previewUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    style={{ filter: f.id === "frame" ? "none" : f.css }}
                  />
                  {f.id === "frame" && frameUrl && (
                    <img
                      src={frameUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />
                  )}
                </div>
                <span className="font-mono text-[9px] tracking-[0.15em] text-white/80 uppercase">
                  {f.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-5">
        <div className="bg-white/5 border border-white/10 rounded-[14px] px-4 py-3.5">
          <div className="font-mono text-[10px] text-white/50 tracking-[0.14em] mb-1">
            SEU NOME · OPCIONAL
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tia Lúcia ✨"
            className="w-full bg-transparent text-white text-[14px] outline-none placeholder:text-white/30"
          />
        </div>
        {allowMessages && (
          <div className="bg-white/5 border border-white/10 rounded-[14px] px-4 py-3.5 mt-2">
            <div className="font-mono text-[10px] text-white/50 tracking-[0.14em] mb-1">
              RECADO PARA OS NOIVOS · OPCIONAL
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Muita felicidade para vocês! 🥂"
              rows={2}
              className="w-full bg-transparent text-white text-[14px] outline-none placeholder:text-white/30 resize-none"
            />
          </div>
        )}
        <button
          onClick={send}
          disabled={sending || (!captured.isVideo && !imgEl)}
          className="mt-3.5 w-full h-[60px] rounded-full bg-white text-d-bg text-[16px] font-medium flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {sending ? (attemptInfo ?? "Enviando…") : <>Enviar para o álbum {Icon.arrowR(14)}</>}
        </button>
        <p className="text-center text-[11.5px] text-white/50 mt-3.5">
          {eventName
            ? `Vai direto para o álbum de ${eventName}.`
            : "Vai direto para o Drive dos noivos."}
        </p>
      </div>
    </MobileShell>
  );
}
