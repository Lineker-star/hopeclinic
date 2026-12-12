'use client';
import { BRAND } from '@/lib/brand';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Save, Loader2, Eye, Smartphone, Monitor, Play, Trash2, CheckCircle, AlertTriangle, Type, Image as ImageIcon,
  Palette, MousePointerClick, CalendarRange, Target, Copy,
} from 'lucide-react';
import { Card, Field, ImageUpload, StringList, Toggle, inputCls } from '@/components/admin/ui';
import {
  newPublicity, normalizePublicity, pubPhase, PUB_LAYOUTS, PUB_EFFECTS, PUB_THEMES,
  type Publicity, type PubLayout,
} from '@/lib/publicity';

const LIST = '/admin-hck-2025/dashboard/publicities';

const QUICK_LINKS = [
  ['Booking form', '/booking'], ['Booking · Gynaecology', '/booking?department=gynecology'], ['Booking · Paediatrics', '/booking?department=pediatrics'],
  ['Contact page', '/contact'], ['Services', '/services'], ['Doctors', '/doctors'],
] as const;

/** Small drawing of each layout for the picker. */
function LayoutSketch({ layout }: { layout: PubLayout }) {
  const box = 'absolute bg-brand-blue-600';
  return (
    <div className="relative w-full h-14 rounded-md bg-brand-blue-100 overflow-hidden">
      {layout === 'split' && <div className={`${box} inset-2 rounded flex gap-1 p-1`}><div className="w-1/3 bg-white/80 rounded-sm" /><div className="flex-1 space-y-1"><div className="h-1.5 bg-brand-yellow-400 rounded" /><div className="h-1 bg-white/50 rounded" /><div className="h-1 bg-white/50 rounded w-2/3" /></div></div>}
      {layout === 'flyer' && <div className={`${box} inset-y-1.5 left-1/4 right-1/4 rounded p-1 space-y-1`}><div className="h-7 bg-white/80 rounded-sm" /><div className="h-1.5 bg-brand-yellow-400 rounded" /></div>}
      {layout === 'fullscreen' && <div className={`${box} inset-0 p-2 flex gap-1`}><div className="w-1/3 bg-white/80 rounded-sm" /><div className="flex-1 space-y-1"><div className="h-2 bg-brand-yellow-400 rounded" /><div className="h-1 bg-white/50 rounded" /></div></div>}
      {layout === 'corner' && <div className={`${box} left-1.5 bottom-1.5 w-1/3 h-9 rounded p-0.5 space-y-0.5`}><div className="h-4 bg-white/80 rounded-sm" /><div className="h-1 bg-brand-yellow-400 rounded" /></div>}
      {layout === 'banner' && <div className={`${box} inset-x-0 bottom-0 h-4 flex items-center gap-1 px-1`}><div className="w-3 h-3 bg-white/80 rounded-sm" /><div className="flex-1 h-1 bg-white/60 rounded" /><div className="w-5 h-2 bg-brand-yellow-400 rounded-sm" /></div>}
    </div>
  );
}

function Section({ title, children, description }: { icon?: typeof Type; title: string; description?: string; children: React.ReactNode }) {
  return <Card title={title} description={description}>{children}</Card>;
}

export default function PublicityEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';
  const [ad, setAd] = useState<Publicity | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone');
  const [lang, setLang] = useState<'fr' | 'en'>('fr');
  const [scale, setScale] = useState(1);
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const ready = useRef(false);

  // Load (or start from a template)
  useEffect(() => {
    (async () => {
      if (isNew) {
        const layout = (new URLSearchParams(window.location.search).get('layout') ?? 'split') as PubLayout;
        setAd(newPublicity(PUB_LAYOUTS.some(l => l.value === layout) ? layout : 'split'));
        setDirty(true);
        return;
      }
      const r = await fetch('/api/admin/publicities', { cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      const found = (d.ads ?? []).find((a: Publicity) => a.id === id);
      if (found) setAd(normalizePublicity(found)); else setMsg({ ok: false, text: 'This publicity no longer exists.' });
    })();
  }, [id, isNew]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  /* Live preview in the iframe */
  const send = useCallback((replay = false) => {
    if (!ad || !ready.current) return;
    frame.current?.contentWindow?.postMessage({ type: 'pub-preview', ad, lang, replay }, window.location.origin);
  }, [ad, lang]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.type === 'pub-preview-ready') { ready.current = true; send(true); } };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [send]);
  useEffect(() => { send(false); }, [send]);
  // Replay the entrance when the look changes
  const look = ad ? `${ad.design.layout}|${ad.design.effect}|${ad.design.theme}|${device}` : '';
  useEffect(() => { if (look) send(true); }, [look]); // eslint-disable-line react-hooks/exhaustive-deps

  const W = device === 'phone' ? 390 : 1280, H = device === 'phone' ? 780 : 800;
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  // Detect the image proportions automatically
  const imageUrl = ad?.content.image_url;
  useEffect(() => {
    if (!imageUrl) return;
    const img = new window.Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        const ratio = Math.round((img.naturalWidth / img.naturalHeight) * 100) / 100;
        setAd(a => (a && Math.abs(a.content.image_ratio - ratio) > 0.01 ? { ...a, content: { ...a.content, image_ratio: ratio } } : a));
      }
    };
    img.src = imageUrl;
  }, [imageUrl]);

  if (!ad) {
    return msg ? <p className="text-sm text-brand-red-500">{msg.text} <Link href={LIST} className="underline">Back to the list</Link></p> : <div className="h-64 bg-white rounded-xl animate-pulse" />;
  }

  const upd = (patch: Partial<Publicity>) => { setAd(a => (a ? { ...a, ...patch } : a)); setDirty(true); setMsg(null); };
  const c = <K extends keyof Publicity['content']>(k: K, v: Publicity['content'][K]) => upd({ content: { ...ad.content, [k]: v } });
  const b = <K extends keyof Publicity['buttons']>(k: K, v: Publicity['buttons'][K]) => upd({ buttons: { ...ad.buttons, [k]: v } });
  const d = <K extends keyof Publicity['design']>(k: K, v: Publicity['design'][K]) => upd({ design: { ...ad.design, [k]: v } });
  const r = <K extends keyof Publicity['rules']>(k: K, v: Publicity['rules'][K]) => upd({ rules: { ...ad.rules, [k]: v } });

  const datesInvalid = Boolean(ad.start_date && ad.end_date && ad.end_date < ad.start_date);
  const phase = pubPhase(ad);

  const save = async (status?: Publicity['status']) => {
    if (datesInvalid) { setMsg({ ok: false, text: 'The end date must be on or after the start date.' }); return; }
    if (!ad.content.image_url && !ad.content.title) { setMsg({ ok: false, text: 'Add at least an image or a title.' }); return; }
    setSaving(true); setMsg(null);
    const body = { ...ad, ...(status ? { status } : {}) };
    try {
      const res = await fetch(isNew ? '/api/admin/publicities' : `/api/admin/publicities/${ad.id}`, {
        method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: false, text: data.error || 'Save failed' }); return; }
      setDirty(false);
      setAd(normalizePublicity(data));
      setMsg({ ok: true, text: body.status === 'active' ? 'Saved — visitors see the change within a minute.' : 'Saved.' });
      if (isNew && data.id) router.replace(`${LIST}/${data.id}`);
    } catch {
      setMsg({ ok: false, text: 'Network error — not saved.' });
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (isNew) { router.push(LIST); return; }
    if (!confirm(`Delete “${ad.name}”? This cannot be undone.`)) return;
    await fetch(`/api/admin/publicities/${ad.id}`, { method: 'DELETE' });
    setDirty(false);
    router.push(LIST);
  };

  const blocking = PUB_LAYOUTS.find(l => l.value === ad.design.layout)?.blocking;

  return (
    <div className="max-w-[1400px]">
      {/* Top bar */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mb-5 bg-surface-soft/95 backdrop-blur border-b border-brand-blue-100 flex flex-wrap items-center gap-3">
        <Link href={LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><ArrowLeft className="w-4 h-4" /> Publicities</Link>
        <input className={`${inputCls} flex-1 min-w-[12rem] font-semibold`} value={ad.name} onChange={e => upd({ name: e.target.value })} aria-label="Internal name" />
        <select className={`${inputCls} w-auto`} value={ad.status} onChange={e => upd({ status: e.target.value as Publicity['status'] })} aria-label="Status">
          <option value="draft">Draft (hidden)</option><option value="active">Active</option><option value="paused">Paused</option>
        </select>
        {!isNew && <a href={`/?ad_preview=${ad.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 border border-brand-blue-100 bg-white px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink"><Eye className="w-4 h-4" /> On the site</a>}
        {ad.status !== 'active' && (
          <button type="button" disabled={saving} onClick={() => save('active')} className="inline-flex items-center gap-1.5 bg-green-700 text-white px-3 py-2 rounded-lg text-sm font-semibold">Save & publish</button>
        )}
        <button type="button" disabled={saving} onClick={() => save()} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save{dirty ? ' *' : ''}
        </button>
      </div>
      {msg && (
        <p role="status" className={`mb-4 flex items-center gap-1.5 text-sm ${msg.ok ? 'text-green-700' : 'text-brand-red-500'}`}>
          {msg.ok ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />} {msg.text}
        </p>
      )}

      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)] gap-6 items-start">
        {/* ── Form ── */}
        <div className="space-y-5 min-w-0">
          <Section icon={Palette} title="Design" description="How the publicity looks and appears.">
            <div>
              <p className="text-xs font-semibold text-brand-ink mb-2">Layout</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PUB_LAYOUTS.map(l => (
                  <button key={l.value} type="button" onClick={() => d('layout', l.value)} title={l.hint}
                    className={`text-left rounded-lg border p-2 transition ${ad.design.layout === l.value ? 'border-brand-blue-600 ring-2 ring-brand-blue-600/15 bg-brand-blue-600/5' : 'border-brand-blue-100 hover:border-brand-blue-600/50'}`}>
                    <LayoutSketch layout={l.value} />
                    <span className="block mt-1.5 text-xs font-semibold text-brand-ink">{l.label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-brand-muted">{PUB_LAYOUTS.find(l => l.value === ad.design.layout)?.hint}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-ink mb-2">Colour theme</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PUB_THEMES).map(([k, th]) => (
                  <button key={k} type="button" onClick={() => d('theme', k)} title={th.label}
                    className={`flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 text-xs font-semibold ${ad.design.theme === k ? 'border-brand-blue-600 ring-2 ring-brand-blue-600/15' : 'border-brand-blue-100'}`}>
                    <span className="w-6 h-6 rounded-full border border-black/10 relative overflow-hidden" style={{ background: th.bg }}>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full" style={{ background: th.accent }} />
                    </span>
                    {th.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-brand-ink">
                  Button & highlight colour
                  <input type="color" value={ad.design.accent || PUB_THEMES[ad.design.theme]?.accent || BRAND.yellow400} onChange={e => d('accent', e.target.value)} className="w-9 h-9 rounded border border-brand-blue-100 p-0.5 bg-white" />
                </label>
                {ad.design.accent && <button type="button" onClick={() => d('accent', '')} className="text-xs text-brand-muted underline">Use the theme colour</button>}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Entrance animation">
                <div className="flex gap-2">
                  <select className={inputCls} value={ad.design.effect} onChange={e => d('effect', e.target.value as Publicity['design']['effect'])}>
                    {PUB_EFFECTS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                  </select>
                  <button type="button" onClick={() => send(true)} className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-brand-blue-100 px-3 text-sm font-semibold text-brand-ink"><Play className="w-4 h-4" /> Replay</button>
                </div>
              </Field>
              {ad.design.layout === 'corner' && (
                <Field label="Corner">
                  <select className={inputCls} value={ad.design.position} onChange={e => d('position', e.target.value as 'left' | 'right')}>
                    <option value="left">Bottom left</option><option value="right">Bottom right</option>
                  </select>
                </Field>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
              <Toggle checked={ad.design.shine} onChange={v => d('shine', v)} label="Light sweep over the image" />
              <Toggle checked={ad.design.pulse_cta} onChange={v => d('pulse_cta', v)} label="Shining main button" />
              <Toggle checked={ad.design.countdown} onChange={v => d('countdown', v)} label="Live countdown to the end date" />
              <Toggle checked={ad.design.float_image} onChange={v => d('float_image', v)} label="Image floats gently" />
              {blocking && <Toggle checked={ad.design.particles} onChange={v => d('particles', v)} label="Floating crosses in the background" />}
              {blocking && <Toggle checked={ad.design.glow} onChange={v => d('glow', v)} label="Coloured glow" />}
              {ad.design.layout === 'split' && <Toggle checked={ad.design.date_seal} onChange={v => d('date_seal', v)} label="Round date badge on the flyer" />}
            </div>
          </Section>

          <Section icon={ImageIcon} title="Flyer / image" description="JPEG, PNG or WebP up to 10 MB. Portrait or landscape: the layout adapts to the proportions.">
            <ImageUpload value={ad.content.image_url} onChange={v => c('image_url', v)} folder="publicities" label="Image" />
            <div className="grid sm:grid-cols-[1fr_auto] gap-3">
              <Field label="Image description (for blind visitors and search engines)"><input className={inputCls} value={ad.content.image_alt} onChange={e => c('image_alt', e.target.value)} /></Field>
              <Field label="Proportions" hint="Detected automatically"><input className={`${inputCls} w-28`} value={`${ad.content.image_ratio} ${ad.content.image_ratio > 1.05 ? '(landscape)' : '(portrait)'}`} readOnly /></Field>
            </div>
          </Section>

          <Section icon={Type} title="Text" description="Leave a field empty to hide it. With the Poster layout only the small label and the note are shown: the flyer carries the message.">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Small label (above the title)"><input className={inputCls} value={ad.content.kicker} onChange={e => c('kicker', e.target.value)} placeholder="24e Campagne Internationale de Santé" /></Field>
              <Field label="Subtitle"><input className={inputCls} value={ad.content.subtitle} onChange={e => c('subtitle', e.target.value)} /></Field>
              <Field label="Title"><input className={inputCls} value={ad.content.title} onChange={e => c('title', e.target.value)} /></Field>
              <Field label="Title — highlighted part"><input className={inputCls} value={ad.content.title_accent} onChange={e => c('title_accent', e.target.value)} /></Field>
            </div>
            <Field label="Paragraph"><textarea rows={3} className={inputCls} value={ad.content.body} onChange={e => c('body', e.target.value)} /></Field>
            <Field label={`Key points (${ad.content.bullets.length})`}><StringList items={ad.content.bullets} onChange={v => c('bullets', v)} placeholder="e.g. Bilan de santé gratuit" /></Field>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Dates (text)"><input className={inputCls} value={ad.content.date_text} onChange={e => c('date_text', e.target.value)} placeholder="Du 06 au 10 décembre 2026" /></Field>
              <Field label="Hours"><input className={inputCls} value={ad.content.time_text} onChange={e => c('time_text', e.target.value)} placeholder="08h00 – 16h00" /></Field>
              <Field label="Place"><input className={inputCls} value={ad.content.place_text} onChange={e => c('place_text', e.target.value)} placeholder="Hope Clinic Bertoua" /></Field>
            </div>
            <Field label="Small print / note"><input className={inputCls} value={ad.content.note} onChange={e => c('note', e.target.value)} placeholder="Consultations sur rendez-vous" /></Field>
          </Section>

          <Section icon={MousePointerClick} title="Buttons" description="Every click is counted in the statistics.">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Main button text"><input className={inputCls} value={ad.buttons.cta_label} onChange={e => b('cta_label', e.target.value)} /></Field>
              <Field label="Main button link" hint="A page of the site (/booking…) or a full https:// address">
                <input className={inputCls} value={ad.buttons.cta_url} onChange={e => b('cta_url', e.target.value)} list="pub-links" />
                <datalist id="pub-links">{QUICK_LINKS.map(([l, u]) => <option key={u} value={u}>{l}</option>)}</datalist>
              </Field>
              <Field label="Phone number (Call button)"><input className={inputCls} value={ad.buttons.phone} onChange={e => b('phone', e.target.value)} placeholder="+237 6…" /></Field>
              <Field label="WhatsApp number"><input className={inputCls} value={ad.buttons.whatsapp} onChange={e => b('whatsapp', e.target.value)} placeholder="+237 6…" /></Field>
            </div>
            <Field label="Pre-filled WhatsApp message"><input className={inputCls} value={ad.buttons.whatsapp_message} onChange={e => b('whatsapp_message', e.target.value)} /></Field>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
              <Toggle checked={ad.buttons.show_share} onChange={v => b('show_share', v)} label="Share button" />
              <Toggle checked={ad.buttons.show_directions} onChange={v => b('show_directions', v)} label="Directions (Google Maps) link" />
            </div>
            {ad.buttons.show_directions && <Field label="Place searched in Google Maps"><input className={inputCls} value={ad.buttons.directions_query} onChange={e => b('directions_query', e.target.value)} /></Field>}
          </Section>

          <Section icon={CalendarRange} title="Schedule" description="Shown automatically from the start date and hidden after the end date (Cameroon time).">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Start date"><input type="date" className={inputCls} value={ad.start_date ?? ''} onChange={e => upd({ start_date: e.target.value || null })} /></Field>
              <Field label="End date"><input type="date" className={inputCls} value={ad.end_date ?? ''} onChange={e => upd({ end_date: e.target.value || null })} /></Field>
              <Field label="Announce it before the start (days)" hint="Shows a countdown to the start"><input type="number" min={0} max={60} className={inputCls} value={ad.rules.promote_before_days} onChange={e => r('promote_before_days', Math.max(0, Number(e.target.value) || 0))} /></Field>
            </div>
            {datesInvalid && <p className="text-sm text-brand-red-500">The end date must be on or after the start date.</p>}
            <p className="text-xs text-brand-body">Today: <b>{{ live: 'showing now', promoting: 'announced (before the start)', scheduled: 'scheduled — not shown yet', paused: 'paused', draft: 'draft — not shown', ended: 'ended — no longer shown' }[phase]}</b>.</p>
          </Section>

          <Section icon={Target} title="Who sees it, where and how often">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Pages">
                <select className={inputCls} value={ad.rules.pages} onChange={e => r('pages', e.target.value as Publicity['rules']['pages'])}>
                  <option value="all">Every page</option><option value="home">Homepage only</option><option value="custom">Chosen pages</option>
                </select>
              </Field>
              <Field label="Audience">
                <select className={inputCls} value={ad.rules.audience} onChange={e => r('audience', e.target.value as Publicity['rules']['audience'])}>
                  <option value="all">Website and app</option><option value="web">Website only</option><option value="app">Installed app only</option>
                </select>
              </Field>
              <Field label="Devices">
                <select className={inputCls} value={ad.rules.device} onChange={e => r('device', e.target.value as Publicity['rules']['device'])}>
                  <option value="all">Phones and computers</option><option value="mobile">Phones only</option><option value="desktop">Computers only</option>
                </select>
              </Field>
              <Field label="Language of the visitor">
                <select className={inputCls} value={ad.rules.language} onChange={e => r('language', e.target.value as Publicity['rules']['language'])}>
                  <option value="all">All languages</option><option value="fr">French only</option><option value="en">English only</option>
                </select>
              </Field>
            </div>
            {ad.rules.pages === 'custom' && (
              <Field label="Pages (start of the address)" hint="e.g. /services, /doctors, /blog — the homepage is /">
                <StringList items={ad.rules.page_paths} onChange={v => r('page_paths', v)} placeholder="/services" />
              </Field>
            )}
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="How often">
                <select className={inputCls} value={ad.rules.frequency} onChange={e => r('frequency', e.target.value as Publicity['rules']['frequency'])}>
                  <option value="session">Once per visit</option><option value="daily">Once per day</option><option value="once">Only once</option><option value="always">Every page load</option>
                </select>
              </Field>
              <Field label="Delay before opening (s)"><input type="number" min={0} max={120} className={inputCls} value={ad.rules.delay_seconds} onChange={e => r('delay_seconds', Math.max(0, Number(e.target.value) || 0))} /></Field>
              <Field label="Close by itself after (s)" hint="0 = stays open"><input type="number" min={0} max={600} className={inputCls} value={ad.rules.auto_close_seconds} onChange={e => r('auto_close_seconds', Math.max(0, Number(e.target.value) || 0))} /></Field>
              <Field label="Order in the rotation" hint="Smaller numbers come first"><input type="number" className={inputCls} value={ad.priority} onChange={e => upd({ priority: Math.round(Number(e.target.value) || 0) })} /></Field>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
              <Toggle checked={ad.rules.dismissible} onChange={v => r('dismissible', v)} label="Visitors can close it" />
              <Toggle checked={ad.rules.exclude_booking} onChange={v => r('exclude_booking', v)} label="Never on the booking form" />
            </div>
          </Section>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
            <button type="button" onClick={remove} className="inline-flex items-center gap-2 text-sm text-brand-red-500 font-semibold"><Trash2 className="w-4 h-4" /> {isNew ? 'Discard' : 'Delete this publicity'}</button>
            {!isNew && (
              <button type="button" onClick={() => router.push(`${LIST}/new?layout=${ad.design.layout}`)} className="inline-flex items-center gap-2 text-sm text-brand-ink font-semibold"><Copy className="w-4 h-4" /> Start another one</button>
            )}
          </div>
        </div>

        {/* ── Live preview ── */}
        <aside className="xl:sticky xl:top-20 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-brand-ink">Live preview</p>
            <div className="flex items-center gap-1 bg-white border border-brand-blue-100 rounded-lg p-0.5">
              {(['phone', 'desktop'] as const).map(dv => (
                <button key={dv} type="button" onClick={() => setDevice(dv)} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${device === dv ? 'bg-brand-blue-600 text-white' : 'text-brand-ink'}`}>
                  {dv === 'phone' ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />} {dv === 'phone' ? 'Phone' : 'Computer'}
                </button>
              ))}
              <button type="button" onClick={() => setLang(l => (l === 'fr' ? 'en' : 'fr'))} className="px-2 py-1 rounded-md text-xs font-bold text-brand-ink" title="Language of the button labels">{lang.toUpperCase()}</button>
              <button type="button" onClick={() => send(true)} className="px-2 py-1 rounded-md text-brand-ink" title="Replay the animation"><Play className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          <div ref={holder} className="w-full">
            <div className="mx-auto overflow-hidden rounded-2xl border-4 border-brand-blue-600 bg-white shadow-xl" style={{ width: W * scale, height: H * scale }}>
              <iframe ref={frame} src="/admin-hck-2025/publicity-preview" title="Publicity preview" className="origin-top-left border-0" style={{ width: W, height: H, transform: `scale(${scale})` }} />
            </div>
          </div>
          <p className="text-xs text-brand-muted">The preview updates as you type. Saved changes reach visitors within about a minute.</p>
        </aside>
      </div>
    </div>
  );
}
