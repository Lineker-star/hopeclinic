'use client';
/**
 * Small shared building blocks for the admin CMS pages.
 */
import { shrinkImage } from '@/lib/upload-image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Loader2, CheckCircle, AlertTriangle, Plus, X, Save } from 'lucide-react';

export const inputCls = 'w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600';
export const labelCls = 'block text-xs font-semibold text-brand-ink mb-1';

/** Load + save one `site_settings` key, merged over defaults. */
export function useSetting<T extends object>(key: string, defaults: T) {
  const [value, setValue] = useState<T>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const defaultsRef = useRef(defaults);

  useEffect(() => {
    fetch(`/api/admin/settings?key=${key}`)
      .then(r => (r.ok ? r.json() : null))
      .then(row => {
        const v = row?.value;
        if (v && typeof v === 'object' && !Array.isArray(v)) setValue({ ...defaultsRef.current, ...v });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [key]);

  const save = useCallback(async (next?: T) => {
    setSaving(true); setStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value: next ?? value }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setStatus({ ok: true, msg: 'Saved — the website updates instantly.' });
      else setStatus({ ok: false, msg: res.status === 503 ? 'Database not available — cannot save. See the banner above.' : data.error || 'Save failed' });
    } catch {
      setStatus({ ok: false, msg: 'Network error — not saved.' });
    } finally {
      setSaving(false);
    }
  }, [key, value]);

  return { value, setValue, loading, saving, status, save, reset: () => setValue(defaultsRef.current) };
}

export function StatusMessage({ status }: { status: { ok: boolean; msg: string } | null }) {
  if (!status) return null;
  return (
    <p role="status" className={`flex items-center gap-1.5 text-sm ${status.ok ? 'text-green-700' : 'text-brand-red-500'}`}>
      {status.ok ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />} {status.msg}
    </p>
  );
}

export function SaveButton({ saving, onClick, label = 'Save changes' }: { saving: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={saving}
      className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700 disabled:opacity-60">
      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {saving ? 'Saving…' : label}
    </button>
  );
}

export function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-brand-blue-100 p-5 space-y-4">
      <div>
        <h2 className="font-bold text-brand-ink">{title}</h2>
        {description && <p className="text-xs text-brand-muted mt-0.5">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-brand-muted mt-1">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-3 text-sm text-brand-ink">
      <span className={`relative w-11 h-6 rounded-full transition-colors ${checked ? 'bg-green-500' : 'bg-brand-blue-100'}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
      {label}
    </button>
  );
}

/** Upload an image to Supabase Storage through /api/admin/upload. */
export function ImageUpload({ value, onChange, folder = 'general', label = 'Image' }: { value: string; onChange: (url: string) => void; folder?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const upload = async (file: File) => {
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('file', await shrinkImage(file));
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) onChange(data.url);
      else setErr(data.error || 'Upload failed');
    } catch {
      setErr('Upload failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex gap-3 items-start">
        <div className="w-24 h-24 rounded-lg border border-brand-blue-100 bg-surface-soft overflow-hidden flex-shrink-0 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <Upload className="w-6 h-6 text-brand-blue-100" />}
        </div>
        <div className="flex-1 space-y-2">
          <input className={inputCls} value={value} onChange={e => onChange(e.target.value)} placeholder="/images/... or https://..." />
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink border border-brand-blue-100 rounded-lg px-3 py-1.5 cursor-pointer hover:border-brand-blue-600">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Upload new
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
          </label>
          {err && <p className="text-xs text-brand-red-500">{err}</p>}
        </div>
      </div>
    </div>
  );
}

/** Editable list of strings. */
export function StringList({ items, onChange, placeholder = 'Add item…' }: { items: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const add = () => { const v = draft.trim(); if (v) { onChange([...items, v]); setDraft(''); } };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <span key={`${it}-${i}`} className="inline-flex items-center gap-1 bg-brand-blue-50 text-brand-ink text-sm px-3 py-1 rounded-full">
            {it}
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${it}`} className="hover:text-brand-red-500"><X className="w-3.5 h-3.5" /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input className={inputCls} value={draft} onChange={e => setDraft(e.target.value)} placeholder={placeholder}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" onClick={add} className="inline-flex items-center gap-1 px-3 rounded-lg bg-brand-blue-600 text-white text-sm"><Plus className="w-4 h-4" /> Add</button>
      </div>
    </div>
  );
}
