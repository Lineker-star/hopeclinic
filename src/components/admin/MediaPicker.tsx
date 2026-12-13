'use client';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload, X } from 'lucide-react';
import { SITE_IMAGES } from '@/lib/media-library';
import { uploadImage } from '@/lib/upload-image';
import { cleanImage } from '@/lib/home-content';
import { inputCls } from './ui';

interface Media { url: string; folder: string }
let cache: Media[] | null = null;

/** Window to choose a photo: upload a new one, reuse an uploaded one, take one of the site, or paste an address. */
function Picker({ onPick, onClose, folder }: { onPick: (url: string) => void; onClose: () => void; folder: string }) {
  const [tab, setTab] = useState<'uploaded' | 'site'>('uploaded');
  const [list, setList] = useState<Media[] | null>(cache);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus();
    fetch('/api/admin/media').then(async r => (r.ok ? r.json() : Promise.reject(new Error()))).then((d: Media[]) => { cache = d; setList(d); })
      .catch(() => { setList(l => l ?? []); setError('Uploaded photos could not be loaded.'); });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError('');
    try { const u = await uploadImage(file, folder); cache = [{ url: u, folder }, ...(cache ?? [])]; onPick(u); } catch (e) { setError(e instanceof Error ? e.message : 'Upload failed'); setBusy(false); }
  };
  const shown = tab === 'site' ? SITE_IMAGES : (list ?? []).map(m => m.url);

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 p-3 sm:p-6 flex items-center justify-center" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label="Choose a photo" tabIndex={-1} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-4xl max-h-full flex flex-col overflow-hidden outline-none">
        <div className="flex items-center justify-between px-5 py-3 border-b border-brand-blue-100">
          <p className="font-bold text-brand-ink">Choose a photo</p>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-lg hover:bg-brand-blue-50"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-5 py-3 space-y-3 border-b border-brand-blue-100">
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="inline-flex items-center justify-center gap-2 bg-brand-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer hover:bg-brand-blue-700 shrink-0 focus-within:ring-2 ring-brand-yellow-400">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {busy ? 'Uploading…' : 'Upload from this device'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={busy} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <form className="flex gap-2 flex-1" onSubmit={e => { e.preventDefault(); const u = cleanImage(url); if (u) onPick(u); else setError('The address must start with https:// or /images/'); }}>
              <input className={inputCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="Or paste an address: https://…" aria-label="Photo address" />
              <button className="px-3 rounded-lg border border-brand-blue-600 text-brand-ink text-sm font-semibold">Use</button>
            </form>
          </div>
          {error && <p role="alert" className="text-sm text-brand-red-500">{error}</p>}
          <div className="flex gap-2" role="tablist">
            {([['uploaded', 'Uploaded photos'], ['site', 'Photos of the site']] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-full text-sm font-semibold ${tab === k ? 'bg-brand-yellow-400 text-brand-ink' : 'bg-brand-blue-50 text-brand-body'}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="overflow-y-auto p-5 min-h-[240px]"><div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {tab === 'uploaded' && !list && <p className="col-span-full text-sm text-brand-muted">Loading…</p>}
          {tab === 'uploaded' && list?.length === 0 && <p className="col-span-full text-sm text-brand-muted">No uploaded photo yet.</p>}
          {shown.map(u => (
            <button key={u} type="button" onClick={() => onPick(u)} title={decodeURI(u.split('/').pop() ?? '')} className="aspect-square rounded-lg overflow-hidden border-2 border-brand-blue-100 hover:border-brand-blue-600 bg-surface-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={decodeURI(u.split('/').pop() ?? '')} loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div></div>
      </div>
    </div>
  );
}

/** A photo field: preview, change, remove. */
export function PhotoField({ value, onChange, folder = 'home', label }: { value: string; onChange: (v: string) => void; folder?: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => setOpen(true)} aria-label={`${label}: choose a photo`} className="w-24 h-16 rounded-lg overflow-hidden border border-brand-blue-100 bg-surface-soft flex items-center justify-center shrink-0 hover:border-brand-blue-600">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <ImagePlus className="w-6 h-6 text-brand-muted" />}
      </button>
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-brand-ink border border-brand-blue-100 rounded-lg px-3 py-1.5 hover:border-brand-blue-600">{value ? 'Change' : 'Choose a photo'}</button>
      {value && <button type="button" onClick={() => onChange('')} aria-label={`${label}: remove the photo`} className="p-2 text-brand-muted hover:text-brand-red-500"><Trash2 className="w-4 h-4" /></button>}
      {open && <Picker folder={folder} onClose={() => setOpen(false)} onPick={u => { onChange(u); setOpen(false); }} />}
    </div>
  );
}
