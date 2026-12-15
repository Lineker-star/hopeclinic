'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Copy, ExternalLink, Eye, EyeOff, GripVertical, History, Loader2, Monitor, Plus, RotateCcw, Send, Smartphone, Trash2, X } from 'lucide-react';
import {
  BLOCK_DEFAULTS, BLOCK_FIELDS, BLOCK_KINDS, MAX_BLOCKS, cleanLink, newId, normalizeObj,
  type Field, type HomeContent, type Obj,
} from '@/lib/home-content';
import { PAGES, type PageId } from '@/lib/pages';
import { EDIT_PARAM } from '@/components/home/HomeContent';
import { StatusMessage } from './ui';
import { Fields, type Lang } from './HomeFields';
import LinkedItems from './LinkedItems';
import { networkChoices } from '@/lib/more-pages';

const API = '/api/admin/page-content';
const SETTINGS = '/admin-hck-2025/dashboard/settings';
interface Version { at: string; by: string }
interface Draft { content: HomeContent; base: string | null }

const draftKey = (page: PageId) => `hc_${page}_draft`;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const when = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const readDraft = (page: PageId): Draft | null => { try { const d = JSON.parse(localStorage.getItem(draftKey(page)) ?? 'null'); return d?.content?.sections ? { content: PAGES[page].normalize(d.content), base: d.base ?? null } : null; } catch { return null; } };

/** Links typed in a form that a visitor could not follow. */
function badLinks(fields: Field[], o: Obj, kind?: string): string[] {
  return fields.flatMap(f => {
    if (f.when && kind && !f.when.includes(kind)) return [];
    const v = o[f.k];
    if (f.type === 'link') return typeof v === 'string' && v.trim() && !cleanLink(v) ? [v] : [];
    return f.type === 'list' && Array.isArray(v) ? (v as Obj[]).flatMap(x => badLinks(f.item, x)) : [];
  });
}

/** Edit one page (see src/lib/pages.ts) with its live preview: draft, publish, versions. */
export default function PageEditor({ page }: { page: PageId }) {
  const { title, path, sections: defs } = PAGES[page];
  const sectionDef = (id: string) => defs.find(d => d.id === id);
  const fixed = defs.filter(d => d.fixed).map(d => d.id);
  const [content, setContent] = useState<HomeContent | null>(null);
  const [saved, setSaved] = useState<HomeContent | null>(null);
  const [base, setBase] = useState<string | null>(null);
  const [history, setHistory] = useState<Version[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>('en');
  const [device, setDevice] = useState<'computer' | 'phone'>('computer');
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [panel, setPanel] = useState<'' | 'add' | 'history'>('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [conflict, setConflict] = useState(false);
  const [failed, setFailed] = useState('');
  const [ready, setReady] = useState(0);
  const [drag, setDrag] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const forms = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await fetch(`${API}?page=${page}`, { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'This page could not be loaded.');
    return d as { content: HomeContent; base: string | null; history: Version[] };
  }, [page]);

  useEffect(() => {
    load().then(d => {
      const draft = readDraft(page);
      const use = draft && !same(draft.content, d.content) ? draft : null;
      setSaved(d.content); setHistory(d.history); setContent(use?.content ?? d.content); setBase(use ? use.base : d.base);
      if (use) setStatus({ ok: true, msg: 'Your unpublished changes are back.' });
    }).catch(e => setFailed(e.message));
  }, [load, page]);

  const dirty = useMemo(() => Boolean(content && saved && !same(content, saved)), [content, saved]);
  useEffect(() => {
    if (!content || !saved) return;
    try { if (dirty) localStorage.setItem(draftKey(page), JSON.stringify({ content, base })); else localStorage.removeItem(draftKey(page)); } catch { /* private window */ }
  }, [content, saved, base, dirty, page]);

  /* ── Preview ── */
  const post = useCallback((m: object) => frame.current?.contentWindow?.postMessage(m, window.location.origin), []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === 'hc-ready') setReady(n => n + 1);
      if (e.data?.type === 'hc-pick' && typeof e.data.id === 'string') { if (page !== 'home' && ['header', 'footer'].includes(e.data.id)) { setStatus({ ok: true, msg: 'The menu and the footer are edited in “Homepage”.' }); return; } setSel(e.data.id); setPanel(''); setTab('edit'); }
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [page]);
  useEffect(() => {
    if (!ready || !content) return;
    const t = setTimeout(() => post({ type: 'hc-home', page, content }), 120);
    return () => clearTimeout(t);
  }, [content, ready, post, page]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => post({ type: 'hc-focus', id: sel ?? 'none' }), 250);
    return () => clearTimeout(t);
  }, [sel, ready, device, post]);
  const open = (id: string | null) => { setSel(id); setPanel(''); if (id === 'app_home') setDevice('phone'); };
  useEffect(() => { forms.current?.scrollTo(0, 0); }, [sel]);
  const refreshPreview = useCallback(() => frame.current?.contentWindow?.dispatchEvent(new Event('hc-refresh')), []);

  if (failed) return <p role="alert" className="bg-white rounded-xl border border-brand-blue-100 p-6 text-brand-red-500">{failed}</p>;
  if (!content || !saved) return <Loader2 className="w-6 h-6 animate-spin text-brand-muted" />;

  /* ── Changes ── */
  const change = (c: HomeContent) => { setContent(c); setStatus(null); };
  const nameOf = (id: string) => { const b = content.blocks[id]; return b ? String(b.name || b.title || BLOCK_KINDS.find(k => k[0] === b.kind)?.[1]) : sectionDef(id)?.label ?? id; };
  const def = sel ? sectionDef(sel) : undefined;
  const block = sel ? content.blocks[sel] : undefined;
  const value = sel ? block ?? content.sections[sel] : undefined;
  const setValue = (v: Obj) => sel && change(block ? { ...content, blocks: { ...content.blocks, [sel]: v } } : { ...content, sections: { ...content.sections, [sel]: v } });
  const at = content.layout.findIndex(l => l.id === sel);
  const moveTo = (id: string, to: number) => {
    const layout = [...content.layout]; const i = layout.findIndex(l => l.id === id);
    if (i < 0 || to < 0 || to >= layout.length || i === to) return;
    const [x] = layout.splice(i, 1); layout.splice(to, 0, x); change({ ...content, layout });
  };
  const toggle = (id: string) => change({ ...content, layout: content.layout.map(l => (l.id === id ? { ...l, on: !l.on } : l)) });
  const full = Object.keys(content.blocks).length >= MAX_BLOCKS;
  const insert = (o: Obj, after: number) => {
    const id = newId(); const layout = [...content.layout]; layout.splice(after + 1, 0, { id, on: true });
    change({ ...content, layout, blocks: { ...content.blocks, [id]: o } }); open(id);
  };
  const addBlock = (kind: string, label: string) => {
    const items = ['cards', 'gallery', 'faq'].includes(kind) ? [1, 2, 3].map(n => ({ title: kind === 'gallery' ? '' : kind === 'faq' ? `Question ${n}` : `Card ${n}`, text: kind === 'gallery' ? '' : 'Your text' })) : [];
    insert(normalizeObj(BLOCK_FIELDS, { kind, title: label, text: kind === 'gallery' || kind === 'video' ? '' : 'Write your text here.', items }, BLOCK_DEFAULTS), at >= 0 ? at : content.layout.length - 1);
  };
  const remove = (id: string) => {
    if (!window.confirm(`Remove “${nameOf(id)}” from this page?`)) return;
    const blocks = { ...content.blocks }; delete blocks[id];
    change({ ...content, blocks, layout: content.layout.filter(l => l.id !== id) }); open(null);
  };

  const publish = async (force = false) => {
    for (const id of [...content.layout.map(l => l.id), ...fixed]) {
      const b = content.blocks[id];
      const bad = badLinks(b ? BLOCK_FIELDS : sectionDef(id)!.fields, b ?? content.sections[id], b ? String(b.kind) : undefined);
      if (bad.length) { open(id); setTab('edit'); setStatus({ ok: false, msg: `Not published: a link in “${nameOf(id)}” will not work (${bad[0].slice(0, 60)}).` }); return; }
    }
    const sent = content;
    setBusy(true); setStatus(null); setConflict(false);
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page, content: sent, base, force }) });
      const d = await r.json().catch(() => ({}));
      if (r.status === 409) setConflict(true);
      else if (!r.ok) setStatus({ ok: false, msg: r.status === 401 ? 'Your session has ended. Log in again: your changes are kept on this device.' : d.error || 'Not published. Please try again.' });
      else {
        setSaved(d.content); setBase(d.base); setHistory(d.history);
        setContent(c => (c === sent ? d.content : c)); // keep what was typed meanwhile
        setStatus({ ok: true, msg: 'Published. The website is up to date.' });
      }
    } catch { setStatus({ ok: false, msg: 'No connection: not published. Your changes are kept on this device.' }); }
    setBusy(false);
  };
  const discard = async (ask = true) => {
    if (ask && !window.confirm('Forget all your unpublished changes?')) return;
    try { const d = await load(); setSaved(d.content); setContent(d.content); setBase(d.base); setHistory(d.history); setConflict(false); setStatus(null); if (sel && !d.content.sections[sel] && !d.content.blocks[sel]) setSel(null); } catch (e) { setStatus({ ok: false, msg: (e as Error).message }); }
  };
  const restore = async (v: Version) => {
    if (dirty && !window.confirm('Replace your unpublished changes with this version?')) return;
    const r = await fetch(`${API}?page=${page}&version=${encodeURIComponent(v.at)}`).catch(() => null);
    const d = r?.ok ? await r.json() : null;
    if (!d) { setStatus({ ok: false, msg: 'This version could not be opened.' }); return; }
    setContent(d.content); open(null); setStatus({ ok: true, msg: `Version of ${when(v.at)} opened. Check the preview, then press Publish.` });
  };

  const iconBtn = 'p-1.5 rounded text-brand-muted hover:text-brand-ink hover:bg-brand-blue-50 disabled:opacity-30';
  const row = (id: string, i: number) => {
    const pinned = i < 0; const on = pinned || content.layout[i].on;
    const edited = !same(content.sections[id] ?? content.blocks[id], saved.sections[id] ?? saved.blocks[id]);
    return (
      <li key={id} draggable={!pinned} onDragStart={e => { setDrag(id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDrag(null)}
        onDragOver={e => { if (drag && !pinned) e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (drag && !pinned) moveTo(drag, i); setDrag(null); }}
        className={`flex items-center rounded-lg border bg-white pr-1 ${drag === id ? 'opacity-40' : ''} border-brand-blue-100 hover:border-brand-blue-600`}>
        {!pinned && <GripVertical className="w-4 h-4 ml-1.5 text-brand-muted/60 cursor-grab shrink-0" aria-hidden />}
        <button type="button" onClick={() => open(id)} className="flex-1 min-w-0 flex items-center gap-2 px-2 py-2.5 text-left text-sm">
          <span className={`truncate font-medium ${on ? 'text-brand-ink' : 'text-brand-muted line-through'}`}>{nameOf(id)}</span>
          {content.blocks[id] && <span className="text-[10px] font-semibold bg-brand-blue-50 text-brand-blue-700 rounded px-1.5 py-0.5 shrink-0">Block</span>}
          {edited && <span title="Changed, not published yet" className="w-2 h-2 rounded-full bg-brand-yellow-400 shrink-0"><span className="sr-only">changed</span></span>}
          {pinned && <ChevronRight className="w-4 h-4 text-brand-muted ml-auto shrink-0" />}
        </button>
        {!pinned && <>
          <button type="button" className={iconBtn} disabled={i === 0} onClick={() => moveTo(id, i - 1)} aria-label={`Move ${nameOf(id)} up`}><ArrowUp className="w-3.5 h-3.5" /></button>
          <button type="button" className={iconBtn} disabled={i === content.layout.length - 1} onClick={() => moveTo(id, i + 1)} aria-label={`Move ${nameOf(id)} down`}><ArrowDown className="w-3.5 h-3.5" /></button>
          <button type="button" className={iconBtn} onClick={() => toggle(id)} aria-label={`${on ? 'Hide' : 'Show'} ${nameOf(id)}`}>{on ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
        </>}
      </li>
    );
  };
  const seo = sel?.endsWith('seo') ? value : undefined;

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100vh-7.5rem)]">
      {/* Title and actions */}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold text-brand-ink mr-auto" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{title}</h1>
        <StatusMessage status={status} />
        {dirty && !status && <span className="text-sm text-brand-muted">Changes not published yet</span>}
        <button type="button" onClick={() => { setPanel(panel === 'history' ? '' : 'history'); setSel(null); setTab('edit'); }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink border border-brand-blue-100 bg-white rounded-lg px-3 py-2 hover:border-brand-blue-600"><History className="w-4 h-4" /> Versions</button>
        {dirty && <button type="button" onClick={() => discard()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink border border-brand-blue-100 bg-white rounded-lg px-3 py-2 hover:border-brand-red-500"><RotateCcw className="w-4 h-4" /> Discard</button>}
        <button type="button" onClick={() => publish()} disabled={!dirty || busy} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white rounded-lg px-5 py-2 text-sm font-bold hover:bg-brand-blue-700 disabled:opacity-50">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} {busy ? 'Publishing…' : 'Publish'}</button>
      </div>
      {conflict && (
        <div role="alert" className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-sm flex flex-wrap items-center gap-3">
          <span className="flex-1 min-w-[240px]">Someone else published this page while you were editing. Publishing yours replaces theirs (it stays in “Versions”).</span>
          <button type="button" onClick={() => publish(true)} className="font-bold underline">Publish mine</button>
          <button type="button" onClick={() => discard()} className="font-bold underline">Open theirs</button>
        </div>
      )}
      <div className="lg:hidden grid grid-cols-2 rounded-lg overflow-hidden border border-brand-blue-600">
        {(['edit', 'preview'] as const).map(t => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`py-2 text-sm font-bold ${tab === t ? 'bg-brand-blue-600 text-white' : 'bg-white text-brand-ink'}`}>{t === 'edit' ? 'Edit' : 'Preview'}</button>)}
      </div>

      <div className="flex-1 min-h-0 flex gap-4">
        {/* Editing panel */}
        <div ref={forms} className={`${tab === 'edit' ? '' : 'hidden'} lg:block w-full lg:w-[380px] xl:w-[420px] shrink-0 lg:overflow-y-auto bg-white rounded-xl border border-brand-blue-100 p-4`}>
          {sel && value ? (
            <div className="space-y-4">
              <button type="button" onClick={() => open(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-700"><ArrowLeft className="w-4 h-4" /> All sections</button>
              <div className="flex items-start gap-1">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-brand-ink">{nameOf(sel)}</h2>
                  <p className="text-xs text-brand-muted">{block ? 'Block you added' : def?.help}</p>
                </div>
                {at >= 0 && <>
                  <button type="button" className={iconBtn} disabled={at === 0} onClick={() => moveTo(sel, at - 1)} aria-label="Move this section up"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" className={iconBtn} disabled={at === content.layout.length - 1} onClick={() => moveTo(sel, at + 1)} aria-label="Move this section down"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" className={iconBtn} onClick={() => toggle(sel)} aria-label={content.layout[at].on ? 'Hide this section' : 'Show this section'}>{content.layout[at].on ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
                </>}
                {block && <>
                  <button type="button" className={iconBtn} disabled={full} onClick={() => insert(structuredClone(block), at)} aria-label="Copy this block"><Copy className="w-4 h-4" /></button>
                  <button type="button" className={`${iconBtn} hover:!text-brand-red-500`} onClick={() => remove(sel)} aria-label="Remove this block"><Trash2 className="w-4 h-4" /></button>
                </>}
              </div>
              {at >= 0 && !content.layout[at].on && <p className="text-sm bg-amber-50 text-amber-900 rounded-lg px-3 py-2">This section is hidden. <button type="button" className="font-bold underline" onClick={() => toggle(sel)}>Show it</button></p>}
              <div className="flex gap-1 rounded-lg bg-brand-blue-50 p-1" role="group" aria-label="Language of the texts">
                {([['en', 'English'], ['fr', 'Français']] as const).map(([l, n]) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${lang === l ? 'bg-white text-brand-ink shadow-sm' : 'text-brand-body'}`}>{n}</button>)}
              </div>
              {lang === 'fr' && <p className="text-[11px] text-brand-muted">Leave a field empty to keep the automatic translation of the English text (shown in grey). After a change in English, check your French text too.</p>}
              <Fields key={`${sel}-${lang}`} fields={block ? BLOCK_FIELDS : def!.fields} value={value} onChange={setValue} lang={lang} kind={block ? String(block.kind) : undefined} />
              {seo && (
                <div className="rounded-lg border border-brand-blue-100 p-3"><p className="text-[11px] text-brand-muted mb-1">On Google</p><p className="text-[#1a0dab] text-base leading-snug">{String(seo.title)}</p><p className="text-xs text-brand-body mt-1">{String(seo.description)}</p></div>
              )}
              {def?.linked && <div className="border-t border-brand-blue-100 pt-4"><LinkedItems key={`${sel}-${lang}`} kind={def.linked} lang={lang} onSaved={refreshPreview} choices={def.linked === 'network' ? networkChoices(content.sections) : undefined} /></div>}
              {def?.settings && <Link href={SETTINGS} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-700 hover:underline">Phone, email, address, hours, social links <ExternalLink className="w-3.5 h-3.5" /></Link>}
              {def && <button type="button" onClick={() => { if (window.confirm(`Put the original texts and photos back in “${def.label}”?`)) change({ ...content, sections: { ...content.sections, [sel]: normalizeObj(def.fields, undefined, def.defaults) } }); }} className="flex items-center gap-1.5 text-xs text-brand-muted hover:text-brand-ink"><RotateCcw className="w-3.5 h-3.5" /> Back to the original content of this section</button>}
            </div>
          ) : panel === 'history' ? (
            <div className="space-y-3">
              <button type="button" onClick={() => setPanel('')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-700"><ArrowLeft className="w-4 h-4" /> All sections</button>
              <h2 className="text-lg font-bold text-brand-ink">Published versions</h2>
              {!history.length && <p className="text-sm text-brand-muted">Versions appear here after the first publication.</p>}
              <ul className="space-y-1.5">{history.map((v, i) => (
                <li key={v.at} className="flex items-center gap-2 rounded-lg border border-brand-blue-100 px-3 py-2 text-sm">
                  <span className="flex-1 min-w-0"><span className="block font-semibold text-brand-ink">{when(v.at)}</span><span className="block truncate text-xs text-brand-muted">{i === 0 ? 'On the website now · ' : ''}{v.by}</span></span>
                  <button type="button" onClick={() => restore(v)} className="text-sm font-semibold text-brand-blue-700 hover:underline">Open</button>
                </li>))}</ul>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-brand-body">Choose a section here, or click on it in the preview. Nothing changes on the website until you press <strong>Publish</strong>.</p>
              <ul className="space-y-1.5">{fixed.includes('header') && row('header', -1)}{content.layout.map((l, i) => row(l.id, i))}{fixed.includes('footer') && row('footer', -1)}</ul>
              {panel === 'add' ? (
                <div className="rounded-xl border-2 border-brand-blue-600 p-3 space-y-1.5">
                  <div className="flex items-center justify-between"><p className="font-bold text-sm text-brand-ink">Which block?</p><button type="button" aria-label="Close" onClick={() => setPanel('')} className={iconBtn}><X className="w-4 h-4" /></button></div>
                  {BLOCK_KINDS.map(([k, l, h]) => <button key={k} type="button" onClick={() => addBlock(k, l)} className="w-full text-left rounded-lg px-3 py-2 hover:bg-brand-blue-50"><span className="block text-sm font-semibold text-brand-ink">{l}</span><span className="block text-xs text-brand-muted">{h}</span></button>)}
                </div>
              ) : <button type="button" disabled={full} onClick={() => setPanel('add')} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-blue-100 py-2.5 text-sm font-semibold text-brand-blue-700 hover:border-brand-blue-600 disabled:opacity-50"><Plus className="w-4 h-4" /> Add a block</button>}
              <div><p className="text-xs font-semibold text-brand-muted mb-1.5">Also</p><ul className="space-y-1.5">{fixed.filter(id => !['header', 'footer'].includes(id)).map(id => row(id, -1))}</ul></div>
            </div>
          )}
        </div>

        {/* Live preview */}
        <div className={`${tab === 'preview' ? 'flex h-[75vh]' : 'hidden'} lg:flex lg:h-auto flex-1 min-w-0 flex-col rounded-xl border border-brand-blue-100 bg-white overflow-hidden`}>
          <div className="flex items-center gap-1 px-3 py-1.5 border-b border-brand-blue-100">
            <p className="text-xs text-brand-muted mr-auto truncate">Preview with your changes{seo ? ' (Google texts are not visible on the page)' : ''}</p>
            {([['en', 'EN'], ['fr', 'FR']] as const).map(([l, n]) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} aria-label={`Preview in ${l === 'en' ? 'English' : 'French'}`} className={`px-2 py-1 rounded text-xs font-bold ${lang === l ? 'bg-brand-yellow-400 text-brand-ink' : 'text-brand-muted'}`}>{n}</button>)}
            <button type="button" aria-label="Computer" aria-pressed={device === 'computer'} onClick={() => setDevice('computer')} className={`p-1.5 rounded ${device === 'computer' ? 'bg-brand-yellow-400 text-brand-ink' : 'text-brand-muted'}`}><Monitor className="w-4 h-4" /></button>
            <button type="button" aria-label="Phone" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')} className={`p-1.5 rounded ${device === 'phone' ? 'bg-brand-yellow-400 text-brand-ink' : 'text-brand-muted'}`}><Smartphone className="w-4 h-4" /></button>
          </div>
          <Preview frame={frame} src={`/${lang}${path === '/' ? '' : path}?${EDIT_PARAM}=1`} width={device === 'phone' ? 390 : 1280} />
        </div>
      </div>
    </div>
  );
}

/** The real homepage in a frame, scaled to the space available. */
function Preview({ frame, src, width }: { frame: React.RefObject<HTMLIFrameElement | null>; src: string; width: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const k = size.w ? Math.min(1, size.w / width) : 1;
  return (
    <div ref={box} className="relative flex-1 min-h-0 overflow-hidden bg-brand-blue-50">
      {size.w > 0 && <iframe ref={frame} src={src} title="Page preview" className="absolute top-0 origin-top-left bg-white border-0" style={{ width, height: size.h / k, transform: `scale(${k})`, left: Math.max(0, (size.w - width * k) / 2) }} />}
    </div>
  );
}
