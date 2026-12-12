'use client';
import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw, Search, Sparkles, Trash2 } from 'lucide-react';
import { Card, StatusMessage, inputCls } from '@/components/admin/ui';

interface Info {
  built_at: string | null;
  sources: Record<string, { documents: number; pieces: number; en: number; fr: number; curated: number; deleted: number; last: string }>;
  embeddings: { done: number; total: number; model: string | null };
  failed: { url: string; error: string }[];
  notCrawled: { source: string; url: string; reason: string }[];
  documents: { title: string; url: string; source: string; lang: string; access: string; crawled_at: string }[];
  gaps: { q: string; lang: string; n: number; at: string }[];
  workflow: string; canDispatch: boolean;
}
const NAME: Record<string, string> = { cmfi: 'CMFI / CMCI', ztf_books: 'ZTF Books', ztf_foundation: 'ZTF Foundation', mercy_works: 'Mercy Works', hopeclinic: 'Hope Clinic', bible: 'The Bible' };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const btn = 'inline-flex items-center gap-2 border border-brand-blue-100 px-4 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600 disabled:opacity-60';

export default function KnowledgePage() {
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/knowledge');
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? 'Could not load');
      setInfo(d as Info); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load'); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- first load
  useEffect(() => { void load(); }, [load]);

  const post = (action: string) => fetch('/api/admin/knowledge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
  const reingest = async () => {
    setBusy('reingest'); setStatus(null);
    const res = await post('reingest').catch(() => null);
    setStatus(res?.ok ? { ok: true, msg: 'Started. It takes about 30 minutes; come back later.' } : { ok: false, msg: 'Could not start it from here. Use “Open on GitHub” → Run workflow.' });
    setBusy('');
  };
  const embed = async () => {
    setBusy('embed'); setStatus(null);
    for (let i = 0; i < 40; i++) {
      const r = await fetch('/api/knowledge/embed', { method: 'POST' }).then(x => x.json()).catch(() => null) as { done?: number; total?: number; model?: string; wait?: number; error?: string } | null;
      if (!r || typeof r.done !== 'number') { setStatus({ ok: false, msg: r?.error ?? 'No answer from the server.' }); break; }
      setInfo(x => x && { ...x, embeddings: { done: r.done!, total: r.total!, model: r.model ?? null } });
      if (r.done >= r.total!) { setStatus({ ok: true, msg: 'Complete: search by meaning is fully on.' }); break; }
      if (r.wait) { setStatus({ ok: false, msg: `${r.error}. Try again in a few minutes, or let the weekly job finish it.` }); break; }
    }
    setBusy('');
  };
  const clearGaps = async () => {
    if (!window.confirm('Remove all the questions from this list?')) return;
    await post('clear_gaps').catch(() => {});
    await load();
  };

  if (error) return <div className="p-6"><StatusMessage status={{ ok: false, msg: error }} /></div>;
  if (!info) return <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-blue-600" /></div>;
  const pct = info.embeddings.total ? Math.floor((info.embeddings.done / info.embeddings.total) * 100) : 0;
  const q = filter.trim().toLowerCase();
  const docs = q ? info.documents.filter(d => `${d.title} ${d.url} ${NAME[d.source]}`.toLowerCase().includes(q)) : info.documents;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-brand-ink">Ministry Knowledge</h1>
        <p className="text-sm text-brand-muted">Where the AI assistant finds its answers about CMFI, the ZTF Foundation, Mercy Works and the Christian faith. Public pages are read again every Monday.</p>
      </div>

      <Card title="Sources" description={`Last reading: ${fmt(info.built_at)}${info.built_at ? '' : '. Only the hand-checked pages are in use until the first one.'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap [&_td]:pr-4 [&_th]:pr-4">
            <thead><tr className="text-left text-xs text-brand-muted border-b border-brand-blue-100"><th className="py-2 pr-3">Source</th><th className="pr-3">Documents</th><th className="pr-3">Pieces</th><th className="pr-3">EN / FR</th><th className="pr-3">Hand-checked</th><th className="pr-3">Removed</th></tr></thead>
            <tbody>{Object.entries(info.sources).map(([id, s]) => (
              <tr key={id} className="border-b border-brand-blue-100 last:border-0 text-brand-ink"><td className="py-2 pr-3 font-semibold">{NAME[id] ?? id}</td><td>{s.documents}</td><td>{s.pieces}</td><td>{s.en} / {s.fr}</td><td>{s.curated}</td><td>{s.deleted}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div>
          <p className="text-sm text-brand-ink mb-1">Search by meaning: <strong>{info.embeddings.done} / {info.embeddings.total}</strong> pieces{info.embeddings.model ? ` (${info.embeddings.model})` : ''}</p>
          <div className="h-2 rounded-full bg-brand-blue-50 overflow-hidden"><div className="h-full bg-brand-blue-600" style={{ width: `${pct}%` }} /></div>
          <p className="text-[11px] text-brand-muted mt-1">It uses the Gemini key saved in AI Assistant. While it is incomplete, the search also works by keywords.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {info.canDispatch && <button type="button" onClick={reingest} disabled={Boolean(busy)} className={btn}><RefreshCw className={`w-4 h-4 ${busy === 'reingest' ? 'animate-spin' : ''}`} /> Read the sources again</button>}
          <a href={info.workflow} target="_blank" rel="noopener noreferrer" className={btn}><ExternalLink className="w-4 h-4" /> {info.canDispatch ? 'Open on GitHub' : 'Read the sources again (GitHub → Run workflow)'}</a>
          {info.embeddings.done < info.embeddings.total && <button type="button" onClick={embed} disabled={Boolean(busy)} className={btn}><Sparkles className={`w-4 h-4 ${busy === 'embed' ? 'animate-pulse' : ''}`} /> Complete the search by meaning</button>}
          <StatusMessage status={status} />
        </div>
      </Card>

      <Card title={`Questions without a good answer (${info.gaps.length})`} description="Questions about the ministry that the sources did not cover. They are anonymous: no visitor, no phone number, no email. Answer the frequent ones in AI Assistant → Knowledge & FAQ.">
        {info.gaps.length ? (
          <>
            <ul className="divide-y divide-brand-blue-100 max-h-80 overflow-y-auto">
              {info.gaps.map(g => <li key={g.q} className="py-2 text-sm text-brand-ink flex gap-3"><span className="flex-1 min-w-0 break-words">{g.q}</span><span className="text-xs text-brand-muted shrink-0">{g.lang.toUpperCase()} · {g.n}× · {fmt(g.at)}</span></li>)}
            </ul>
            <button type="button" onClick={clearGaps} className={btn}><Trash2 className="w-4 h-4" /> Clear the list</button>
          </>
        ) : <p className="text-sm text-brand-muted">None yet.</p>}
      </Card>

      <Card title={`Pages in use (${info.documents.length})`}>
        <label className="relative block max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search a title or an address…" className={`${inputCls} pl-9`} />
        </label>
        <ul className="divide-y divide-brand-blue-100 max-h-96 overflow-y-auto">
          {docs.slice(0, 300).map((d, i) => (
            <li key={i} className="py-2 text-sm flex gap-3"><a href={d.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate text-brand-blue-700 hover:underline">{d.title}</a><span className="text-xs text-brand-muted shrink-0">{NAME[d.source]} · {d.lang.toUpperCase()} · {d.access.replace('_', ' ')}</span></li>
          ))}
        </ul>
      </Card>

      <Card title="Not read" description="Pages left out on purpose, and pages that gave nothing at the last reading.">
        <ul className="space-y-1.5 text-sm text-brand-ink">{info.notCrawled.map(n => <li key={n.url} className="break-words"><strong>{n.url}</strong>: {n.reason}</li>)}</ul>
        {info.failed.length > 0 && (
          <details className="text-sm"><summary className="cursor-pointer font-semibold text-brand-ink">{info.failed.length} pages failed or were empty</summary>
            <ul className="mt-2 space-y-1 text-xs text-brand-muted max-h-64 overflow-y-auto">{info.failed.map((f, i) => <li key={i} className="break-all">{f.url}: {f.error}</li>)}</ul>
          </details>
        )}
      </Card>
    </div>
  );
}
