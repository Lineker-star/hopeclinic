'use client';
import { BRAND } from '@/lib/brand';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Megaphone, Plus, Eye, Pencil, Copy, Trash2, Pause, Play, ArrowUp, ArrowDown, RotateCcw, Loader2, Search,
  MousePointerClick, BarChart3, CalendarRange, Sparkles, RefreshCw, ChevronDown, Settings2, LayoutTemplate,
} from 'lucide-react';
import { Card, Field, SaveButton, StatusMessage, Toggle, inputCls, useSetting } from '@/components/admin/ui';
import { useCampaign } from '@/hooks/useSiteSettings';
import { campaignStatus } from '@/lib/site-settings';
import {
  DEFAULT_PUB_SETTINGS, PUB_LAYOUTS, PUB_EFFECTS, PUB_THEMES, pubPhase, clinicToday,
  type Publicity, type PublicitySettings, type PubPhase,
} from '@/lib/publicity';

const BASE = '/admin-hck-2025/dashboard/publicities';

interface DayStat { publicity_id: string; day: string; views: number; clicks: number; closes: number }

const PHASE: Record<PubPhase, { label: string; cls: string }> = {
  live: { label: 'Showing now', cls: 'bg-green-100 text-green-800' },
  promoting: { label: 'Promoting (before start)', cls: 'bg-blue-100 text-blue-800' },
  scheduled: { label: 'Scheduled', cls: 'bg-indigo-100 text-indigo-800' },
  paused: { label: 'Paused', cls: 'bg-amber-100 text-amber-800' },
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-700' },
  ended: { label: 'Ended', cls: 'bg-gray-100 text-gray-500' },
};

const FILTERS: { key: string; label: string; test: (p: PubPhase) => boolean }[] = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'showing', label: 'Showing', test: p => p === 'live' || p === 'promoting' },
  { key: 'scheduled', label: 'Scheduled', test: p => p === 'scheduled' },
  { key: 'off', label: 'Drafts & paused', test: p => p === 'draft' || p === 'paused' },
  { key: 'ended', label: 'Ended', test: p => p === 'ended' },
];

const fmtDay = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—');

/** Views per day, last 14 days (single series, hover for the numbers). */
function MiniBars({ days, stats }: { days: string[]; stats: Map<string, DayStat> }) {
  const max = Math.max(1, ...days.map(d => stats.get(d)?.views ?? 0));
  return (
    <div className="flex items-end gap-[2px] h-10" role="img" aria-label="Views per day, last 14 days">
      {days.map(d => {
        const s = stats.get(d);
        const v = s?.views ?? 0;
        return (
          <div key={d} className="group relative flex-1 h-full flex items-end">
            <div className="w-full rounded-t-[4px] bg-brand-blue-700/80 group-hover:bg-brand-blue-600 transition-colors" style={{ height: `${Math.max(v ? 8 : 2, (v / max) * 100)}%`, opacity: v ? 1 : 0.25 }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block whitespace-nowrap rounded-md bg-brand-blue-600 text-white text-[11px] px-2 py-1 z-10">
              {fmtDay(d)} · {v} views · {s?.clicks ?? 0} clicks
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function PublicitiesPage() {
  const router = useRouter();
  const [ads, setAds] = useState<Publicity[]>([]);
  const [stats, setStats] = useState<DayStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { campaign } = useCampaign();
  const cs = campaignStatus(campaign);
  const rot = useSetting<PublicitySettings>('publicity_settings', DEFAULT_PUB_SETTINGS);
  const today = clinicToday();

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/publicities', { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not load the publicities');
      setAds(d.ads ?? []); setStats(d.stats ?? []); setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the publicities');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) - (13 - i) * 86_400_000).toISOString().slice(0, 10)), [today]);
  const byAd = useMemo(() => {
    const m = new Map<string, Map<string, DayStat>>();
    for (const s of stats) { if (!m.has(s.publicity_id)) m.set(s.publicity_id, new Map()); m.get(s.publicity_id)!.set(s.day, s); }
    return m;
  }, [stats]);
  const totals = useMemo(() => stats.reduce((t, s) => ({ views: t.views + s.views, clicks: t.clicks + s.clicks }), { views: 0, clicks: 0 }), [stats]);
  const phases = useMemo(() => new Map(ads.map(a => [a.id, pubPhase(a, today)])), [ads, today]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map(f => [f.key, ads.filter(a => f.test(phases.get(a.id)!)).length])), [ads, phases]);

  const visible = ads.filter(a => FILTERS.find(f => f.key === filter)!.test(phases.get(a.id)!) && (!q || `${a.name} ${a.content.title} ${a.content.title_accent}`.toLowerCase().includes(q.toLowerCase())));

  const act = async (id: string, body: object, label: string) => {
    setBusy(`${id}:${label}`);
    try {
      const r = await fetch(`/api/admin/publicities/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); alert(d.error || 'Action failed'); }
      await load();
    } finally { setBusy(null); }
  };
  const remove = async (a: Publicity) => {
    if (!confirm(`Delete “${a.name}” and its statistics? This cannot be undone.`)) return;
    setBusy(`${a.id}:delete`);
    await fetch(`/api/admin/publicities/${a.id}`, { method: 'DELETE' });
    setBusy(null); load();
  };
  const duplicate = async (a: Publicity) => {
    setBusy(`${a.id}:dup`);
    const r = await fetch('/api/admin/publicities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...a, id: undefined, name: `${a.name} (copy)`, status: 'draft' }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (r.ok && d.id) router.push(`${BASE}/${d.id}`); else load();
  };
  /** Swap priorities with the neighbour (the list is in display order). */
  const move = async (i: number, dir: -1 | 1) => {
    const a = ads[i], b = ads[i + dir];
    if (!a || !b) return;
    setBusy(`${a.id}:move`);
    const pa = a.priority === b.priority ? b.priority + (dir === -1 ? -1 : 1) : b.priority;
    await Promise.all([
      fetch(`/api/admin/publicities/${a.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ priority: pa }) }),
      fetch(`/api/admin/publicities/${b.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ priority: a.priority }) }),
    ]);
    setBusy(null); load();
  };

  const s = rot.value;
  const setS = <K extends keyof PublicitySettings>(k: K, v: PublicitySettings[K]) => rot.setValue(p => ({ ...p, [k]: v }));
  const showing = ads.filter(a => { const p = phases.get(a.id); return p === 'live' || p === 'promoting'; });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <Megaphone className="w-6 h-6 text-brand-blue-600" /> Publicities
          </h1>
          <p className="text-sm text-brand-muted">Create advert pop-ups, banners and cards, schedule them, and follow how many visitors see and click them.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/?ad_preview=all" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-brand-blue-100 bg-white px-4 py-2.5 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
            <Eye className="w-4 h-4" /> Preview rotation
          </a>
          <div className="relative">
            <button type="button" onClick={() => setMenu(m => !m)} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700">
              <Plus className="w-4 h-4" /> New publicity <ChevronDown className="w-4 h-4" />
            </button>
            {menu && (
              <div className="absolute right-0 mt-1 w-80 bg-white border border-brand-blue-100 rounded-xl shadow-xl z-30 p-1.5">
                {PUB_LAYOUTS.map(l => (
                  <Link key={l.value} href={`${BASE}/new?layout=${l.value}`} className="flex gap-3 rounded-lg p-2.5 hover:bg-surface-soft">
                    <LayoutTemplate className="w-5 h-5 text-brand-blue-700 shrink-0 mt-0.5" />
                    <span><span className="block text-sm font-semibold text-brand-ink">{l.label}</span><span className="block text-xs text-brand-muted">{l.hint}</span></span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Showing now', value: String(showing.length), icon: Sparkles, color: '#047857' },
          { label: 'Views · 30 days', value: totals.views.toLocaleString('en'), icon: Eye, color: BRAND.blue600 },
          { label: 'Clicks · 30 days', value: totals.clicks.toLocaleString('en'), icon: MousePointerClick, color: '#DB2777' },
          { label: 'Click rate', value: pct(totals.clicks, totals.views), icon: BarChart3, color: BRAND.blue700 },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl border border-brand-blue-100 p-4">
            <div className="flex items-center justify-between"><span className="text-xs font-semibold text-brand-muted">{k.label}</span><k.icon className="w-4 h-4" style={{ color: k.color }} /></div>
            <p className="mt-1 text-2xl font-bold text-brand-ink tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Rotation + main campaign */}
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 items-start">
        <section className="bg-white rounded-xl border border-brand-blue-100">
          <button type="button" onClick={() => setShowSettings(v => !v)} className="w-full flex items-center justify-between p-4 text-left">
            <span>
              <span className="flex items-center gap-2 font-bold text-brand-ink"><Settings2 className="w-4 h-4" /> How publicities take turns</span>
              <span className="block text-xs text-brand-muted mt-0.5">
                {!s.enabled ? 'Turned off — no publicity is shown.' : s.mode === 'carousel'
                  ? `Slideshow: all current publicities in one pop-up, ${s.carousel_seconds || 'manual'}${s.carousel_seconds ? ' s per slide' : ''}.`
                  : `One after the other, ${s.gap_seconds} s apart${s.max_per_visit ? `, at most ${s.max_per_visit} per visit` : ''}.`}
                {s.enabled && s.include_main_campaign ? ' Main campaign first.' : ''}
                {s.enabled && s.repeat_minutes > 0 ? ` Repeats every ${s.repeat_minutes} min as a reminder.` : ''}
              </span>
            </span>
            <ChevronDown className={`w-5 h-5 text-brand-muted transition-transform ${showSettings ? 'rotate-180' : ''}`} />
          </button>
          {showSettings && (
            <div className="border-t border-brand-blue-100 p-4 space-y-4">
              <Toggle checked={s.enabled} onChange={v => setS('enabled', v)} label="Show publicities on the website and in the app" />
              <div className="grid sm:grid-cols-2 gap-2">
                {([['sequence', 'One after the other', 'Each publicity opens on its own; the next one follows after a pause.'], ['carousel', 'Slideshow', 'All current pop-ups in one window, sliding automatically.']] as const).map(([v, l, h]) => (
                  <label key={v} className={`flex gap-3 p-3 rounded-lg border cursor-pointer ${s.mode === v ? 'border-brand-blue-600 bg-brand-blue-600/5' : 'border-brand-blue-100'}`}>
                    <input type="radio" name="mode" checked={s.mode === v} onChange={() => setS('mode', v)} className="mt-1" />
                    <span><span className="block text-sm font-semibold">{l}</span><span className="block text-xs text-brand-muted">{h}</span></span>
                  </label>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Repeat every (minutes)" hint="Reminder: the whole round again. 0 = once per page load"><input type="number" min={0} max={1440} step={0.5} className={inputCls} value={s.repeat_minutes} onChange={e => setS('repeat_minutes', Math.max(0, Number(e.target.value) || 0))} /></Field>
                <Field label="Pause between pop-ups (s)"><input type="number" min={0} max={600} className={inputCls} value={s.gap_seconds} onChange={e => setS('gap_seconds', Math.max(0, Number(e.target.value) || 0))} /></Field>
                <Field label="Slideshow: seconds per slide" hint="0 = visitor uses the arrows"><input type="number" min={0} max={60} className={inputCls} value={s.carousel_seconds} onChange={e => setS('carousel_seconds', Math.max(0, Number(e.target.value) || 0))} /></Field>
                <Field label="Max pop-ups per visit" hint="0 = no limit"><input type="number" min={0} max={50} className={inputCls} value={s.max_per_visit} onChange={e => setS('max_per_visit', Math.max(0, Number(e.target.value) || 0))} /></Field>
              </div>
              <Toggle checked={s.include_main_campaign} onChange={v => setS('include_main_campaign', v)} label="Include the main campaign pop-up first in every round (on each page load and each reminder)" />
              <Toggle checked={s.wait_for_main_campaign} onChange={v => setS('wait_for_main_campaign', v)} label="Wait until the main campaign pop-up is closed" />
              <Toggle checked={s.show_reopen_button} onChange={v => setS('show_reopen_button', v)} label="Show an “Announcements” button so visitors can see them all again" />
              <div className="flex items-center gap-3"><SaveButton saving={rot.saving} onClick={() => rot.save()} /><StatusMessage status={rot.status} /></div>
            </div>
          )}
        </section>

        <section className="bg-gradient-to-br from-brand-blue-700 to-brand-blue-600 text-white rounded-xl p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-white">Main campaign pop-up</p>
          <p className="mt-1 font-bold">{campaign.title} {campaign.title_accent}</p>
          <p className="text-xs text-brand-blue-50">{cs.phase === 'ongoing' ? `Live · ${cs.daysLeft} day(s) left` : cs.phase === 'upcoming' ? `Starts in ${cs.daysToStart} day(s)` : cs.phase === 'ended' ? 'Ended' : 'Turned off'} — shown first, before the publicities below.</p>
          <Link href="/admin-hck-2025/dashboard/campaign" className="mt-3 inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 rounded-lg px-3 py-1.5 text-sm font-semibold">
            <Pencil className="w-4 h-4" /> Edit the main campaign
          </Link>
        </section>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(f => (
          <button key={f.key} type="button" onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${filter === f.key ? 'bg-brand-blue-600 text-white border-brand-blue-600' : 'bg-white text-brand-ink border-brand-blue-100'}`}>
            {f.label} <span className="opacity-60">{counts[f.key] ?? 0}</span>
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="w-4 h-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      {error && <p className="text-sm text-brand-red-500">{error}</p>}
      {loading ? (
        <div className="space-y-3">{[0, 1].map(i => <div key={i} className="h-40 bg-white rounded-xl animate-pulse" />)}</div>
      ) : visible.length === 0 ? (
        <Card title="No publicity here yet">
          <p className="text-sm text-brand-body">Use <b>New publicity</b> to create one: upload a flyer, write the text, pick a design and the dates.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {visible.map(a => {
            const i = ads.findIndex(x => x.id === a.id);
            const ph = phases.get(a.id)!;
            const st = byAd.get(a.id) ?? new Map<string, DayStat>();
            const isBusy = (k: string) => busy === `${a.id}:${k}`;
            const layout = PUB_LAYOUTS.find(l => l.value === a.design.layout)?.label;
            const effect = PUB_EFFECTS.find(e => e.value === a.design.effect)?.label;
            return (
              <li key={a.id} className="bg-white rounded-xl border border-brand-blue-100 p-4 flex flex-col md:flex-row gap-4">
                <Link href={`${BASE}/${a.id}`} className="shrink-0 w-full md:w-36 h-40 md:h-auto rounded-lg overflow-hidden border border-brand-blue-100 flex items-center justify-center" style={{ background: PUB_THEMES[a.design.theme]?.bg }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.content.image_url ? <img src={a.content.image_url} alt="" className="w-full h-full object-cover object-top" /> : <Megaphone className="w-8 h-8 text-brand-blue-50" />}
                </Link>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${PHASE[ph].cls}`}>{PHASE[ph].label}</span>
                    <span className="text-[11px] font-semibold text-brand-muted">#{i + 1} in the rotation</span>
                  </div>
                  <Link href={`${BASE}/${a.id}`} className="block font-bold text-brand-ink hover:underline truncate">{a.name}</Link>
                  <p className="text-xs text-brand-body flex items-center gap-1.5"><CalendarRange className="w-3.5 h-3.5" /> {fmtDay(a.start_date)} → {fmtDay(a.end_date)}{a.rules.promote_before_days ? ` · announced ${a.rules.promote_before_days} day(s) before` : ''}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {[layout, effect, PUB_THEMES[a.design.theme]?.label, a.rules.audience === 'all' ? 'Website + app' : a.rules.audience === 'web' ? 'Website only' : 'App only',
                      a.rules.pages === 'all' ? 'All pages' : a.rules.pages === 'home' ? 'Homepage' : `${a.rules.page_paths.length} page(s)`,
                      a.rules.device !== 'all' ? (a.rules.device === 'mobile' ? 'Phones' : 'Computers') : null,
                      a.rules.language !== 'all' ? a.rules.language.toUpperCase() : null].filter(Boolean).map(tag => (
                      <span key={tag} className="text-[11px] bg-surface-soft text-brand-ink rounded-md px-2 py-0.5">{tag}</span>
                    ))}
                  </div>
                </div>
                <div className="md:w-56 shrink-0 space-y-2">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div><p className="text-lg font-bold text-brand-ink tabular-nums">{a.views ?? 0}</p><p className="text-[10px] text-brand-muted uppercase">Views</p></div>
                    <div><p className="text-lg font-bold text-brand-ink tabular-nums">{a.clicks ?? 0}</p><p className="text-[10px] text-brand-muted uppercase">Clicks</p></div>
                    <div><p className="text-lg font-bold text-brand-ink tabular-nums">{pct(a.clicks ?? 0, a.views ?? 0)}</p><p className="text-[10px] text-brand-muted uppercase">Rate</p></div>
                  </div>
                  <MiniBars days={days} stats={st} />
                </div>
                <div className="flex md:flex-col flex-wrap gap-1.5 md:w-36 shrink-0">
                  <Link href={`${BASE}/${a.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-blue-600 text-white px-3 py-1.5 text-xs font-semibold"><Pencil className="w-3.5 h-3.5" /> Edit & design</Link>
                  <a href={`/?ad_preview=${a.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-brand-blue-100 px-3 py-1.5 text-xs font-semibold text-brand-ink"><Eye className="w-3.5 h-3.5" /> Preview on site</a>
                  <button type="button" disabled={!!busy} onClick={() => act(a.id, { status: a.status === 'active' ? 'paused' : 'active' }, 'status')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${a.status === 'active' ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800'}`}>
                    {isBusy('status') ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : a.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {a.status === 'active' ? 'Pause' : 'Activate'}
                  </button>
                  <div className="flex gap-1">
                    <button type="button" title="Earlier in the rotation" disabled={!!busy || i === 0} onClick={() => move(i, -1)} className="flex-1 inline-flex justify-center rounded-lg border border-brand-blue-100 py-1.5 disabled:opacity-40"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" title="Later in the rotation" disabled={!!busy || i === ads.length - 1} onClick={() => move(i, 1)} className="flex-1 inline-flex justify-center rounded-lg border border-brand-blue-100 py-1.5 disabled:opacity-40"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" title="Duplicate" disabled={!!busy} onClick={() => duplicate(a)} className="flex-1 inline-flex justify-center rounded-lg border border-brand-blue-100 py-1.5">{isBusy('dup') ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}</button>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" title="Show it again to visitors who already closed it" disabled={!!busy} onClick={() => act(a.id, { action: 'show_again' }, 'again')} className="flex-1 inline-flex justify-center rounded-lg border border-brand-blue-100 py-1.5">{isBusy('again') ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}</button>
                    <button type="button" title="Reset the statistics" disabled={!!busy} onClick={() => { if (confirm('Reset the views and clicks of this publicity?')) act(a.id, { action: 'reset_stats' }, 'reset'); }} className="flex-1 inline-flex justify-center rounded-lg border border-brand-blue-100 py-1.5"><RotateCcw className="w-3.5 h-3.5" /></button>
                    <button type="button" title="Delete" disabled={!!busy} onClick={() => remove(a)} className="flex-1 inline-flex justify-center rounded-lg border border-red-200 text-brand-red-500 py-1.5">{isBusy('delete') ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

