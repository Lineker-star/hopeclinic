const MAX_SIDE = 2400;
const LIMIT = 4_000_000; // the hosting refuses requests above 4.5 MB

/** Make a phone photo light enough to send and fast to open: at most 2400 px, WebP. Other files are returned unchanged. */
export async function shrinkImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 600_000) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const make = (type: string, q: number) => new Promise<Blob | null>(r => c.toBlob(r, type, q));
    let out = await make('image/webp', 0.86);
    // Older Safari cannot write WebP and answers with a PNG: use JPEG there, unless the picture may be transparent
    if (out && out.type !== 'image/webp' && (file.type === 'image/jpeg' || out.size > LIMIT)) out = await make('image/jpeg', 0.86);
    if (!out || out.size >= file.size) return file;
    return new File([out], file.name.replace(/\.\w+$/, '') + (out.type === 'image/webp' ? '.webp' : out.type === 'image/jpeg' ? '.jpg' : '.png'), { type: out.type });
  } catch { return file; }
}

/** Send a picture to the media storage; returns its address. Throws a readable message. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const ready = await shrinkImage(file);
  if (ready.size > LIMIT) throw new Error('This file is too heavy (4 MB at most).');
  const fd = new FormData(); fd.append('file', ready); fd.append('folder', folder);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({})) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || 'The photo could not be uploaded.');
  return data.url;
}
