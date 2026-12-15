'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Eye, EyeOff, Loader2, Plus, Trash2 } from 'lucide-react';
import { DEFAULT_SITE_INFO, type SiteInfo } from '@/lib/site-settings';
import type { SectionDef } from '@/lib/home-content';
import { BLOG_CATEGORIES, GALLERY_GROUPS, NETWORK_KEYS, REGIONS, STAFF_GROUPS } from '@/lib/more-pages';
import type { Lang } from './HomeFields';
import { Field, SaveButton, StatusMessage, Toggle, inputCls, labelCls, useSetting } from './ui';
import { PhotoField } from './MediaPicker';

const BASE = '/admin-hck-2025/dashboard';
type Row = Record<string, unknown> & { id: string };
type Col = { k: string; label: string; type?: 'area' | 'image' | 'number' | 'toggle' | 'color' | 'select'; options?: [string, string][]; fr?: 'translations' | 'content_fr'; min?: number; max?: number };
interface Source { api: string; page: string; title: string; note: string; name: string; image?: string; /** Column that shows or hides the item */ on?: string; order?: boolean; cols: Col[]; add?: Record<string, unknown>; max?: number }

/** What can be edited in place. The complete forms stay in their own admin pages. */
const SOURCES: Partial<Record<NonNullable<SectionDef['linked']>, Source>> = {
  departments: { api: 'departments', page: 'departments', title: 'Departments', note: 'The first ones of this list are shown.', name: 'name', image: 'image_url', on: 'is_active', order: true, cols: [{ k: 'name', label: 'Name', fr: 'translations' }, { k: 'description', label: 'Description', type: 'area', fr: 'translations' }, { k: 'image_url', label: 'Photo', type: 'image' }, { k: 'color', label: 'Colour', type: 'color' }] },
  doctors: { api: 'doctors', page: 'doctors', title: 'Doctors', note: 'Doctors marked “Featured” are shown first.', name: 'name', image: 'image_url', on: 'is_active', order: true, cols: [{ k: 'title_prefix', label: 'Title' }, { k: 'name', label: 'Name' }, { k: 'specialization', label: 'Speciality', fr: 'translations' }, { k: 'bio', label: 'Presentation', type: 'area', fr: 'translations' }, { k: 'image_url', label: 'Photo', type: 'image' }, { k: 'experience_years', label: 'Years of experience', type: 'number', min: 0, max: 70 }, { k: 'is_featured', label: 'Featured on the homepage', type: 'toggle' }] },
  blog: { api: 'blog', page: 'blog', title: 'Articles', note: 'Published articles are shown, the newest first. Write the article itself in “All options”.', name: 'title', image: 'cover_image_url', on: 'is_published', cols: [{ k: 'title', label: 'Title', fr: 'translations' }, { k: 'excerpt', label: 'Summary', type: 'area', fr: 'translations' }, { k: 'cover_image_url', label: 'Photo', type: 'image' }, { k: 'category', label: 'Category', type: 'select', options: BLOG_CATEGORIES }, { k: 'is_featured', label: 'Featured: shown large at the top of the Blog page', type: 'toggle' }] },
  testimonials: { api: 'testimonials', page: 'testimonials', title: 'Testimonials', note: 'All the visible ones are shown, in this order.', name: 'patient_name', image: 'image_url', on: 'is_active', order: true, add: { patient_name: 'New testimonial', content: '…', rating: 5, is_active: false }, cols: [{ k: 'patient_name', label: 'Name' }, { k: 'patient_location', label: 'Place' }, { k: 'content', label: 'Testimonial', type: 'area', fr: 'translations' }, { k: 'rating', label: 'Stars', type: 'number', min: 1, max: 5 }, { k: 'image_url', label: 'Photo', type: 'image' }] },
  partners: { api: 'partners', page: 'partners', title: 'Partners', note: 'All the visible ones are shown, in this order.', name: 'name', image: 'logo_url', on: 'is_active', order: true, add: { name: 'New partner', is_active: false }, cols: [{ k: 'name', label: 'Name' }, { k: 'logo_url', label: 'Logo', type: 'image' }, { k: 'website_url', label: 'Website' }] },
  news: { api: 'news-bar', page: 'news-bar', title: 'News bar (scrolling line)', note: 'All the visible messages scroll, in this order.', name: 'content', on: 'is_active', order: true, add: { content: 'New message', is_active: false }, cols: [{ k: 'content', label: 'Message', type: 'area', fr: 'content_fr' }] },
  staff: { api: 'staff', page: 'staff', title: 'People', note: 'Each person appears in the tab of their group.', name: 'name', image: 'image_url', on: 'is_active', order: true, add: { name: 'New person', title: 'Role', category: 'SUPPORT_STAFF', is_active: false }, cols: [{ k: 'name', label: 'Name' }, { k: 'title', label: 'Role', fr: 'translations' }, { k: 'category', label: 'Group', type: 'select', options: STAFF_GROUPS }, { k: 'department', label: 'Department' }, { k: 'bio', label: 'Presentation', type: 'area', fr: 'translations' }, { k: 'image_url', label: 'Photo', type: 'image' }] },
  gallery: { api: 'gallery', page: 'gallery', title: 'Photos and videos', note: 'All the visible ones are shown, in this order.', name: 'caption', image: 'url', on: 'is_active', order: true, add: { type: 'image', url: '/images/site/page-gallery.webp', caption: 'New photo', category: 'facility', is_active: false }, cols: [{ k: 'url', label: 'Photo (for a video: change it in “All options”)', type: 'image' }, { k: 'caption', label: 'Caption', fr: 'translations' }, { k: 'category', label: 'Category', type: 'select', options: GALLERY_GROUPS }] },
  network: { api: 'network', page: 'network', title: 'Clinics', note: 'A new clinic is placed at Bertoua: write its real position (find it on maps.google.com: right-click the place, then click the numbers to copy them).', name: 'name', order: true, add: { name: 'New clinic', city: 'Bertoua', country: 'Cameroon', region: 'East Cameroon', status: 'PLANNED', latitude: 4.5774, longitude: 13.6846 }, cols: [{ k: 'name', label: 'Name', fr: 'translations' }, { k: 'city', label: 'City' }, { k: 'country', label: 'Country' }, { k: 'region', label: 'Region', type: 'select', options: REGIONS }, { k: 'status', label: 'Status (key colour on the map)', type: 'select', options: NETWORK_KEYS.map(k => [String(k.status), String(k.label)]) }, { k: 'latitude', label: 'Latitude (north–south, e.g. 4.5774)', type: 'number', min: -90, max: 90 }, { k: 'longitude', label: 'Longitude (east–west, e.g. 13.6846)', type: 'number', min: -180, max: 180 }, { k: 'year_founded', label: 'Year founded', type: 'number', min: 1990, max: 2100 }, { k: 'is_hq', label: 'Headquarters (bigger point, star)', type: 'toggle' }, { k: 'description', label: 'Description', type: 'area', fr: 'translations' }] },
};

async function send(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Not saved. Please try again.');
  return d as Row;
}

/** Items kept in another admin page (doctors, partners…), edited right inside the homepage editor. Saved at once. */
/** `choices`: options of a field taken from the page being edited (for example the map keys for a clinic's status). */
export default function LinkedItems({ kind, lang, onSaved, choices }: { kind: NonNullable<SectionDef['linked']>; lang: Lang; onSaved: () => void; choices?: Record<string, [string, string][]> }) {
  if (kind === 'hours') return <Hours onSaved={onSaved} />;
  if (kind === 'campaign') return <More href={`${BASE}/campaign`} label="Edit the campaign (title, dates, flyer, services)" />;
  const base = SOURCES[kind];
  const src = base && choices ? { ...base, cols: base.cols.map(c => (choices[c.k] ? { ...c, options: choices[c.k] } : c)) } : base;
  return src ? <Items key={kind} src={src} lang={lang} onSaved={onSaved} /> : null;
}
const More = ({ href, label }: { href: string; label: string }) => <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-700 hover:underline">{label} <ExternalLink className="w-3.5 h-3.5" /></Link>;

function Items({ src, lang, onSaved }: { src: Source; lang: Lang; onSaved: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const api = `/api/admin/${src.api}`;

  const load = useCallback(async () => {
    try { const r = await fetch(api, { cache: 'no-store' }); if (!r.ok) throw new Error(); setRows(await r.json()); } catch { setRows([]); setError('This list could not be loaded.'); }
  }, [api]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- first load
  useEffect(() => { load(); }, [load]);

  const run = async (id: string, job: () => Promise<void>) => { setBusy(id); setError(''); try { await job(); onSaved(); } catch (e) { setError(e instanceof Error ? e.message : 'Not saved'); } finally { setBusy(''); } };
  const patch = (id: string, body: Record<string, unknown>, form = false) => run(id, async () => { const d = await send(`${api}/${id}`, 'PUT', body); setRows(r => r!.map(x => (x.id === id ? { ...x, ...d } : x))); if (form) setDraft({}); });
  const move = (i: number, d: number) => run('order', async () => {
    const a = [...rows!]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x);
    setRows(a);
    try { await Promise.all(a.map((y, n) => (Number(y.order_index) === n + 1 ? null : send(`${api}/${y.id}`, 'PUT', { order_index: n + 1 })))); } finally { await load(); }
  });
  const toggleOpen = (r: Row) => { if (Object.keys(draft).length && !window.confirm('Leave without saving this item?')) return; setOpen(open === r.id ? null : r.id); setDraft({}); };
  const small = 'p-1.5 rounded text-brand-muted hover:text-brand-ink hover:bg-brand-blue-50 disabled:opacity-30';

  return (
    <div className="space-y-2">
      <div>
        <p className="font-bold text-brand-ink text-sm">{src.title}</p>
        <p className="text-[11px] text-brand-muted">{src.note} <strong>Changes here are saved on the website at once</strong>, without “Publish”.</p>
      </div>
      {error && <p role="alert" className="text-sm text-brand-red-500">{error}</p>}
      {!rows && <Loader2 className="w-5 h-5 animate-spin text-brand-muted" />}
      <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
        {rows?.map((r, i) => {
          const on = !src.on || r[src.on] !== false;
          const get = (c: Col) => draft[c.k] ?? r[c.k];
          const frKey = (c: Col) => (c.fr === 'content_fr' ? 'content_fr' : `${c.k}_translations`);
          const getFr = (c: Col) => String(c.fr === 'content_fr' ? draft.content_fr ?? r.content_fr ?? '' : ((draft[frKey(c)] ?? r[frKey(c)]) as Record<string, string> | null)?.fr ?? '');
          const setFr = (c: Col, v: string) => setDraft(d => ({ ...d, [frKey(c)]: c.fr === 'content_fr' ? v || null : { ...((d[frKey(c)] ?? r[frKey(c)] ?? {}) as object), fr: v } }));
          const cols = lang === 'fr' ? src.cols.filter(c => c.fr) : src.cols;
          return (
            <div key={r.id} className={`rounded-lg border bg-white ${open === r.id ? 'border-brand-blue-600' : 'border-brand-blue-100'}`}>
              <div className="flex items-center gap-1 pr-1">
                <button type="button" onClick={() => toggleOpen(r)} aria-expanded={open === r.id} className="flex-1 min-w-0 flex items-center gap-2 px-2.5 py-2 text-left text-sm text-brand-ink">
                  <ChevronDown className={`w-4 h-4 shrink-0 text-brand-muted transition-transform ${open === r.id ? 'rotate-180' : ''}`} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src.image && r[src.image] ? <img src={String(r[src.image])} alt="" loading="lazy" className="w-10 h-7 rounded object-cover shrink-0" /> : null}
                  <span className={`truncate ${on ? '' : 'line-through text-brand-muted'}`}>{String(r[src.name] || `${src.title} ${i + 1}`)}</span>
                </button>
                {busy === r.id && <Loader2 className="w-4 h-4 animate-spin text-brand-muted" />}
                {src.on && <button type="button" className={small} disabled={Boolean(busy)} onClick={() => patch(r.id, { [src.on!]: !on })} aria-label={`${on ? 'Hide' : 'Show'} ${String(r[src.name] ?? '')}`}>{on ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>}
                {src.order && <>
                  <button type="button" className={small} disabled={i === 0 || Boolean(busy)} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" className={small} disabled={i === rows.length - 1 || Boolean(busy)} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="w-3.5 h-3.5" /></button>
                </>}
              </div>
              {open === r.id && (
                <div className="border-t border-brand-blue-100 p-3 space-y-3">
                  {cols.map(c => {
                    if (lang === 'fr') return <Field key={c.k} label={c.label}>{c.type === 'area' ? <textarea rows={4} lang="fr" className={inputCls} value={getFr(c)} placeholder={String(r[c.k] ?? '').slice(0, 90)} onChange={e => setFr(c, e.target.value)} /> : <input lang="fr" className={inputCls} value={getFr(c)} placeholder={String(r[c.k] ?? '')} onChange={e => setFr(c, e.target.value)} />}</Field>;
                    const v = get(c); const set = (x: unknown) => setDraft(d => ({ ...d, [c.k]: x }));
                    if (c.type === 'image') return <div key={c.k}><span className={labelCls}>{c.label}</span><PhotoField value={String(v ?? '')} folder={src.api} label={c.label} onChange={set} /></div>;
                    if (c.type === 'toggle') return <Toggle key={c.k} checked={v === true} onChange={set} label={c.label} />;
                    if (c.type === 'select') return <Field key={c.k} label={c.label}><select className={inputCls} value={String(v ?? '')} onChange={e => set(e.target.value)}>{(c.options!.some(([o]) => o === String(v ?? '')) ? c.options! : [[String(v ?? ''), String(v ?? '')] as [string, string], ...c.options!]).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select></Field>;
                    return <Field key={c.k} label={c.label}>{c.type === 'area' ? <textarea rows={4} className={inputCls} value={String(v ?? '')} onChange={e => set(e.target.value)} /> : <input type={c.type ?? 'text'} min={c.min} max={c.max} step={c.type === 'number' ? 'any' : undefined} className={c.type === 'color' ? 'h-9 w-16 rounded border border-brand-blue-100' : inputCls} value={String(v ?? (c.type === 'color' ? '#1769E0' : ''))} onChange={e => set(c.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)} />}</Field>;
                  })}
                  <div className="flex items-center gap-3"><SaveButton saving={busy === r.id} label="Save on the website" onClick={() => { if (Object.keys(draft).length) patch(r.id, draft, true); }} />{Object.keys(draft).length > 0 && <span className="text-xs text-brand-muted">Not saved yet</span>}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-1">
        {src.add && lang === 'en' && <button type="button" disabled={Boolean(busy)} onClick={() => run('add', async () => { const d = await send(api, 'POST', { ...src.add, order_index: (rows?.length ?? 0) + 1 }); await load(); setOpen(d.id); setDraft({}); })} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><Plus className="w-4 h-4" /> {src.on ? 'Add (hidden at first)' : 'Add'}</button>}
        <More href={`${BASE}/${src.page}`} label={`All options: ${src.title}`} />
      </div>
    </div>
  );
}

/** Phone and hours come from Site Settings; the same fields, here. */
function Hours({ onSaved }: { onSaved: () => void }) {
  const { value: s, setValue, loading, saving, status, save } = useSetting<SiteInfo>('site_info', DEFAULT_SITE_INFO);
  if (loading) return <Loader2 className="w-5 h-5 animate-spin text-brand-muted" />;
  const row = (i: number, v: Partial<SiteInfo['hours'][number]>) => setValue(p => ({ ...p, hours: p.hours.map((x, j) => (j === i ? { ...x, ...v } : x)) }));
  return (
    <div className="space-y-3">
      <p className="font-bold text-brand-ink text-sm">Hours and emergency number</p>
      <p className="text-[11px] text-brand-muted">Used on the whole website. <strong>Saved at once</strong>, without “Publish”. Write “Closed” for a day without consultation. Bookable days are set in Operations → Schedule.</p>
      {s.hours.map((h, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <input aria-label="Days" className={inputCls} value={h.days} onChange={e => row(i, { days: e.target.value })} />
          <input aria-label="Hours" className={inputCls} value={h.hours} onChange={e => row(i, { hours: e.target.value })} />
          <label className="flex items-center gap-1 text-[11px] text-brand-body"><input type="checkbox" checked={Boolean(h.emergency)} onChange={e => row(i, { emergency: e.target.checked })} /> Emergency</label>
          <button type="button" aria-label={`Remove ${h.days}`} onClick={() => setValue(p => ({ ...p, hours: p.hours.filter((_, j) => j !== i) }))} className="p-1.5 text-brand-muted hover:text-brand-red-500"><Trash2 className="w-4 h-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setValue(p => ({ ...p, hours: [...p.hours, { days: '', hours: '' }] }))} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><Plus className="w-4 h-4" /> Add a line</button>
      <Field label="Emergency phone (24/7)"><input className={inputCls} value={s.emergency_phone} onChange={e => setValue(p => ({ ...p, emergency_phone: e.target.value }))} /></Field>
      <div className="flex flex-wrap items-center gap-4"><SaveButton saving={saving} label="Save on the website" onClick={() => save().then(onSaved)} /><More href={`${BASE}/settings`} label="All contact details" /></div>
      <StatusMessage status={status} />
    </div>
  );
}
