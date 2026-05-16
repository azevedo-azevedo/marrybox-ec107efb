// Tiny in-memory store to pass a captured File between guest routes
// (capture → preview → success/error) without putting it on the URL.

type Captured = {
  file: File;
  previewUrl: string;
  isVideo: boolean;
};

let current: Captured | null = null;
let lastCount: number | null = null;

export function setCaptured(file: File) {
  if (current) URL.revokeObjectURL(current.previewUrl);
  current = {
    file,
    previewUrl: URL.createObjectURL(file),
    isVideo: file.type.startsWith('video/'),
  };
}

export function getCaptured(): Captured | null {
  return current;
}

export function clearCaptured() {
  if (current) URL.revokeObjectURL(current.previewUrl);
  current = null;
}

export function setLastCount(n: number | null) {
  lastCount = n;
}
export function getLastCount() {
  return lastCount;
}

type LastFile = { name: string; size: number; isVideo: boolean };
let lastFile: LastFile | null = null;

export function setLastFile(f: LastFile) {
  lastFile = f;
}
export function getLastFile(): LastFile | null {
  return lastFile;
}

let lastDownloadUrl: string | null = null;

export function setLastDownloadUrl(url: string) {
  if (lastDownloadUrl) URL.revokeObjectURL(lastDownloadUrl);
  lastDownloadUrl = url;
}
export function getLastDownloadUrl(): string | null {
  return lastDownloadUrl;
}
export function clearLastDownloadUrl() {
  if (lastDownloadUrl) URL.revokeObjectURL(lastDownloadUrl);
  lastDownloadUrl = null;
}

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drive-upload`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const FIVE_MB = 5 * 1024 * 1024;

async function fetchJson(body: unknown) {
  const res = await fetch(FN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON,
      Authorization: `Bearer ${ANON}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Edge function ${res.status}: ${await res.text()}`);
  return res.json();
}

async function uploadMultipart(
  slug: string,
  file: File,
  uploaderName: string,
  message: string,
) {
  const fd = new FormData();
  fd.append('slug', slug);
  fd.append('file', file, file.name);
  if (uploaderName) fd.append('uploader_name', uploaderName);
  if (message) fd.append('message', message);
  const res = await fetch(FN_URL, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Upload ${res.status}: ${await res.text()}`);
  return res.json() as Promise<{ ok: true; count: number | null }>;
}

async function uploadResumable(
  slug: string,
  file: File,
  uploaderName: string,
  message: string,
) {
  const init = await fetchJson({
    action: 'init-resumable',
    slug,
    filename: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
  });
  const uploadUrl = init.uploadUrl as string;

  // Single PUT — Drive accepts the whole file in one shot.
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!putRes.ok) throw new Error(`Drive PUT ${putRes.status}: ${await putRes.text()}`);
  const { id: driveFileId } = await putRes.json();

  return (await fetchJson({
    action: 'complete',
    slug,
    drive_file_id: driveFileId,
    filename: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    uploader_name: uploaderName || null,
    message: message || null,
  })) as { ok: true; count: number | null };
}

/**
 * Upload with exponential backoff (1s, 2s, 4s, 8s).
 * Picks multipart for small files, resumable for >5MB.
 */
export async function uploadCapture(opts: {
  slug: string;
  file: File;
  uploaderName?: string;
  message?: string;
  onAttempt?: (attempt: number, error?: Error) => void;
}): Promise<{ ok: true; count: number | null }> {
  const delays = [0, 1000, 2000, 4000, 8000];
  let lastErr: Error | undefined;
  for (let i = 0; i < delays.length; i++) {
    if (delays[i]) await new Promise((r) => setTimeout(r, delays[i]));
    opts.onAttempt?.(i + 1, lastErr);
    try {
      const result =
        opts.file.size > FIVE_MB
          ? await uploadResumable(opts.slug, opts.file, opts.uploaderName ?? '', opts.message ?? '')
          : await uploadMultipart(opts.slug, opts.file, opts.uploaderName ?? '', opts.message ?? '');
      return result;
    } catch (e) {
      lastErr = e as Error;
      console.warn('[uploadCapture] attempt failed', i + 1, lastErr.message);
    }
  }
  throw lastErr ?? new Error('Upload failed');
}
