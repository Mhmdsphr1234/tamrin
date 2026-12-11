// Saving files. Web: a normal download. Android: the file is written to the app's cache and handed to the
// system share sheet, so the user can save it to Files / Google Drive / Telegram, etc.
import { isNative } from './native';

export function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

export async function saveTextFile(text: string, filename: string, mime = 'application/json'): Promise<'shared' | 'downloaded'> {
  if (isNative()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const res = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: filename, files: [res.uri], dialogTitle: filename });
    return 'shared';
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export const MAX_IMPORT_BYTES = 80 * 1024 * 1024;

export function readFileText(file: File): Promise<string> {
  return new Promise((ok, fail) => {
    if (file.size > MAX_IMPORT_BYTES) {
      fail(new Error('file_too_large'));
      return;
    }
    const r = new FileReader();
    r.onload = () => ok(String(r.result ?? ''));
    r.onerror = () => fail(r.error);
    r.readAsText(file);
  });
}

/** Resize a photo in the browser and return a compact WebP (or JPEG) data URL. */
export function imageToDataUrl(file: File, maxSide = 640): Promise<string> {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let data = c.toDataURL('image/webp', 0.7);
      if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', 0.75);
      ok(data);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fail(new Error('bad_image'));
    };
    img.src = url;
  });
}

/** Web only: fetch every exercise frame once so the service worker caches them for offline use. */
export async function cacheAllImages(urls: string[], onProgress: (done: number, total: number) => void): Promise<void> {
  let done = 0;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift()!;
      try {
        await fetch(u, { cache: 'reload' });
      } catch {
        /* keep going */
      }
      done += 1;
      onProgress(done, urls.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
