'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, Plus, Trash2 } from 'lucide-react';
import { ICONS, cleanLink, translatable, type Field, type Obj } from '@/lib/home-content';
import { ICON_MAP } from '@/components/home/HomeContent';
import { inputCls, labelCls, Toggle } from './ui';
import { PhotoField } from './MediaPicker';

const PAGES: [string, string][] = [
  ['/booking', 'Booking'], ['/services', 'Services'], ['/doctors', 'Doctors'], ['/about', 'About'], ['/staff', 'Staff'], ['/blog', 'Blog & news'], ['/gallery', 'Gallery'],
  ['/hope-clinics-network', 'Network'], ['/contact', 'Contact'], ['/dashboard', 'Track an appointment'], ['/my-appointments', 'My appointments'], ['/app', 'Get the app'], ['/feedback', 'Give feedback'], ['/', 'Homepage'],
];
export type Lang = 'en' | 'fr';

/** Value for a new list item. */
const blank = (fields: Field[]): Obj => Object.fromEntries(fields.map(f => [f.k, f.type === 'toggle' ? true : f.type === 'list' ? [] : f.type === 'number' ? f.min : f.type === 'select' ? f.options[0][0] : f.type === 'color' ? '#1769E0' : '']));

/** Form drawn from the homepage schema (src/lib/home-content.ts), in English or for the French version. */
export function Fields({ fields, value, onChange, lang, kind }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; lang: Lang; kind?: string }) {
  const shown = fields.filter(f => (!f.when || !kind || f.when.includes(kind)) && (lang === 'en' || translatable(f) || (f.type === 'list' && f.item.some(translatable))));
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v });
  const setFr = (k: string, v: string) => { const fr = { ...value.fr }; if (v) fr[k] = v; else delete fr[k]; onChange({ ...value, fr }); };
  if (!shown.length) return <p className="text-sm text-brand-muted">Nothing to translate here.</p>;
  return (
    <div className="space-y-4">
      {shown.map(f => {
        const v = value[f.k];
        const str = typeof v === 'string' ? v : '';
        if (f.type === 'toggle') return <div key={f.k}><Toggle checked={v === true} onChange={x => set(f.k, x)} label={f.label} />{f.hint && <p className="text-[11px] text-brand-muted mt-1">{f.hint}</p>}</div>;
        if (f.type === 'list') return <List key={f.k} field={f} items={Array.isArray(v) ? v as Obj[] : []} onChange={x => set(f.k, x)} lang={lang} />;
        const hint = f.hint && <span className="block text-[11px] text-brand-muted mt-1">{f.hint}</span>;
        if (f.type === 'image') return <div key={f.k}><span className={labelCls}>{f.label}</span><PhotoField value={str} onChange={x => set(f.k, x)} label={f.label} />{hint}</div>;
        if (f.type === 'color') return (
          <div key={f.k}><span className={labelCls}>{f.label}</span>
            <div className="flex items-center gap-2">
              <input type="color" aria-label={f.label} className="h-10 w-14 cursor-pointer rounded-lg border border-brand-blue-100 bg-white p-1" value={/^#[0-9a-f]{6}$/i.test(str) ? str : '#1769E0'} onChange={e => set(f.k, e.target.value.toUpperCase())} />
              <input className={inputCls} aria-label={`${f.label} (code)`} maxLength={7} value={str} onChange={e => set(f.k, e.target.value.trim())} placeholder="#1769E0" />
            </div>{hint}</div>
        );
        if (f.type === 'icon') return <IconField key={f.k} label={f.label} value={str} onChange={x => set(f.k, x)} />;
        if (f.type === 'link') return <LinkField key={f.k} label={f.label} hint={f.hint} value={str} onChange={x => set(f.k, x)} pages={f.k !== 'video'} />;
        if (lang === 'fr') {
          const t = value.fr?.[f.k] ?? '';
          const props = { className: inputCls, value: t, placeholder: str ? `${str.slice(0, 90)}${str.length > 90 ? '…' : ''}` : '', maxLength: f.type === 'text' || f.type === 'area' ? f.max : undefined, lang: 'fr' };
          return <label key={f.k} className="block"><span className={labelCls}>{f.label}</span>{f.type === 'area' ? <textarea {...props} rows={rows(t || str)} onChange={e => setFr(f.k, e.target.value)} /> : <input {...props} onChange={e => setFr(f.k, e.target.value)} />}</label>;
        }
        return (
          <label key={f.k} className="block">
            <span className={labelCls}>{f.label}</span>
            {f.type === 'area' ? <textarea className={inputCls} rows={rows(str)} maxLength={f.max} value={str} onChange={e => set(f.k, e.target.value)} />
              : f.type === 'text' ? <input className={inputCls} maxLength={f.max} value={str} onChange={e => set(f.k, e.target.value)} />
              : f.type === 'select' ? <select className={inputCls} value={String(v)} onChange={e => set(f.k, e.target.value)}>{f.options.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
              : f.type === 'number' ? <input type="number" min={f.min} max={f.max} step="any" className={inputCls} value={v === undefined ? '' : String(v)} onChange={e => set(f.k, e.target.value === '' ? '' : Number(e.target.value))} /> : null}
            {hint}
          </label>
        );
      })}
    </div>
  );
}
const rows = (s: string) => Math.min(12, Math.max(2, Math.ceil(s.length / 46) + (s.match(/\n/g)?.length ?? 0)));

function LinkField({ label, value, onChange, hint, pages }: { label: string; value: string; onChange: (v: string) => void; hint?: string; pages: boolean }) {
  const known = PAGES.some(p => p[0] === value);
  const bad = value.trim() !== '' && !cleanLink(value);
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-col sm:flex-row gap-2">
        {pages && <select aria-label={`${label}: page of the site`} className={`${inputCls} sm:!w-40 shrink-0`} value={known ? value : ''} onChange={e => onChange(e.target.value)}><option value="">Other address</option>{PAGES.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select>}
        <input aria-label={label} aria-invalid={bad} className={`${inputCls} ${bad ? '!border-brand-red-500' : ''}`} value={value} onChange={e => onChange(e.target.value)} placeholder={pages ? '/booking, https://…, tel:+237…' : 'https://…'} />
      </div>
      {bad && <p className="text-[11px] text-brand-red-500 mt-1">This address will not work. Use a page (/booking), https://…, tel:+237… or mailto:…</p>}
      {hint && <span className="block text-[11px] text-brand-muted mt-1">{hint}</span>}
    </div>
  );
}

function IconField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto rounded-lg border border-brand-blue-100 p-1.5" role="radiogroup" aria-label={label}>
        <button type="button" role="radio" aria-checked={!value} onClick={() => onChange('')} className={`h-8 px-2 rounded text-xs font-semibold ${!value ? 'bg-brand-yellow-400 text-brand-ink' : 'text-brand-muted hover:bg-brand-blue-50'}`}>None</button>
        {ICONS.map(i => { const I = ICON_MAP[i]; return <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={i} title={i} onClick={() => onChange(i)} className={`w-8 h-8 rounded flex items-center justify-center ${value === i ? 'bg-brand-yellow-400 text-brand-ink' : 'text-brand-blue-700 hover:bg-brand-blue-50'}`}><I className="w-4 h-4" /></button>; })}
      </div>
    </div>
  );
}

function List({ field, items, onChange, lang }: { field: Extract<Field, { type: 'list' }>; items: Obj[]; onChange: (v: Obj[]) => void; lang: Lang }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => { const a = [...items]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); onChange(a); if (open === i) setOpen(i + d); };
  const name = (x: Obj) => { for (const k of ['label', 'title', 'text', 'value']) { const s = (lang === 'fr' && x.fr?.[k]) || x[k]; if (typeof s === 'string' && s.trim()) return x.value && k === 'label' ? `${x.value} · ${s}` : s; } return ''; };
  const pic = (x: Obj) => String(x.image || x.url || '');
  const small = 'p-1.5 rounded text-brand-muted hover:text-brand-ink hover:bg-brand-blue-50 disabled:opacity-30';
  return (
    <fieldset className="min-w-0">
      <legend className={labelCls}>{field.label} <span className="font-normal text-brand-muted">({items.length})</span></legend>
      {field.hint && <p className="text-[11px] text-brand-muted -mt-0.5 mb-1.5">{field.hint}</p>}
      <div className="space-y-1.5">
        {items.map((x, i) => (
          <div key={i} className={`rounded-lg border ${open === i ? 'border-brand-blue-600' : 'border-brand-blue-100'} bg-white`}>
            <div className="flex items-center gap-1 pr-1">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex-1 min-w-0 flex items-center gap-2 px-2.5 py-2 text-left text-sm text-brand-ink">
                <ChevronDown className={`w-4 h-4 shrink-0 text-brand-muted transition-transform ${open === i ? 'rotate-180' : ''}`} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {pic(x) && <img src={pic(x)} alt="" className="w-10 h-7 rounded object-cover shrink-0" />}
                <span className={`truncate ${x.on === false ? 'line-through text-brand-muted' : ''}`}>{name(x) || `${field.one} ${i + 1}`}</span>
              </button>
              {lang === 'en' && <>
                <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${field.one} ${i + 1} up`}><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" className={small} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${field.one} ${i + 1} down`}><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" className={small} disabled={items.length >= field.max} onClick={() => { onChange([...items.slice(0, i + 1), structuredClone(x), ...items.slice(i + 1)]); setOpen(i + 1); }} aria-label={`Copy ${field.one} ${i + 1}`}><Copy className="w-3.5 h-3.5" /></button>
                <button type="button" className={`${small} hover:!text-brand-red-500`} onClick={() => { onChange(items.filter((_, j) => j !== i)); setOpen(null); }} aria-label={`Remove ${field.one} ${i + 1}`}><Trash2 className="w-3.5 h-3.5" /></button>
              </>}
            </div>
            {open === i && <div className="border-t border-brand-blue-100 p-3"><Fields fields={field.item} value={x} lang={lang} onChange={v => onChange(items.map((y, j) => (j === i ? v : y)))} /></div>}
          </div>
        ))}
        {lang === 'en' && items.length < field.max && (
          <button type="button" onClick={() => { onChange([...items, blank(field.item)]); setOpen(items.length); }} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-blue-100 py-2 text-sm font-semibold text-brand-blue-700 hover:border-brand-blue-600"><Plus className="w-4 h-4" /> Add: {field.one.toLowerCase()}</button>
        )}
      </div>
    </fieldset>
  );
}
