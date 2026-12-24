import { get, set, del } from 'idb-keyval';
import { uid } from './utils';

/**
 * Images live in IndexedDB (LocalStorage caps at ~5MB, which a handful of photos would exceed).
 * Everything else lives in LocalStorage. Images are downscaled before saving.
 */
const PREFIX = 'planner2027:img:';
const cache = new Map<string, string>();

/** Set by the account layer so photos follow the user to every device. */
interface Remote {
  upload: (id: string, dataUrl: string) => Promise<void>;
  download: (id: string) => Promise<string | null>;
  remove: (id: string) => Promise<void>;
}
let remote: Remote | null = null;
export const setImageRemote = (r: Remote | null) => {
  remote = r;
};

export async function compressImage(file: File, maxSide = 1400, quality = 0.82): Promise<Blob> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = bitmapUrl;
    });
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('compress failed'))), 'image/jpeg', quality),
    );
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

export async function saveImage(file: File, existingId?: string): Promise<string> {
  const blob = await compressImage(file);
  const dataUrl = await blobToDataUrl(blob);
  const id = existingId ?? uid();
  await set(PREFIX + id, dataUrl);
  cache.set(id, dataUrl);
  remote?.upload(id, dataUrl).catch(() => {});
  return id;
}

export async function loadImage(id: string): Promise<string | undefined> {
  if (cache.has(id)) return cache.get(id);
  let v = await get<string>(PREFIX + id);
  if (!v && remote) {
    v = (await remote.download(id).catch(() => null)) ?? undefined;
    if (v) await set(PREFIX + id, v);
  }
  if (v) cache.set(id, v);
  return v;
}

export const clearImageCache = () => cache.clear();

export async function deleteImage(id: string) {
  cache.delete(id);
  await del(PREFIX + id);
  remote?.remove(id).catch(() => {});
}
