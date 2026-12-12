export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { isAdminDbConfigured } from '@/lib/supabase';
import { readCurated, readGaps, readIndex, readVectors, writeGaps } from '@/lib/knowledge-server';

const REPO = process.env.KNOWLEDGE_GITHUB_REPO || 'Lineker-star/hopeclinic';
const WORKFLOW = `https://github.com/${REPO}/actions/workflows/knowledge.yml`;

/** Admin: what the assistant knows about the ministry, the last crawl and the questions it could not answer. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const [c, idx, vec, gaps] = await Promise.all([readCurated(), isAdminDbConfigured() ? readIndex().catch(() => null) : null, isAdminDbConfigured() ? readVectors().catch(() => null) : null, readGaps()]);
    const docs = [...c.docs, ...(idx?.docs ?? [])]; const chunks = [...c.chunks, ...(idx?.chunks ?? [])];
    const live = new Map(docs.filter(d => !d.deleted_at).map(d => [d.id, d]));
    const sources: Record<string, { documents: number; pieces: number; en: number; fr: number; curated: number; deleted: number; last: string }> = {};
    const row = (s: string) => (sources[s] ??= { documents: 0, pieces: 0, en: 0, fr: 0, curated: 0, deleted: 0, last: '' });
    for (const d of docs) {
      const r = row(d.source);
      if (d.deleted_at) { r.deleted++; continue; }
      r.documents++; r[d.lang]++; if (d.curated) r.curated++; if (d.crawled_at > r.last) r.last = d.crawled_at;
    }
    for (const x of chunks) { const d = live.get(x.doc); if (d) row(d.source).pieces++; }
    return NextResponse.json({
      built_at: idx?.built_at ?? null, sources,
      embeddings: { done: chunks.filter(x => vec?.v[x.id]).length, total: chunks.length, model: vec?.model ?? null },
      failed: idx?.report?.failed ?? [], notCrawled: idx?.report?.notCrawled ?? [],
      documents: [...live.values()].map(d => ({ title: d.title, url: d.url, source: d.source, lang: d.lang, access: d.access, crawled_at: d.crawled_at })),
      gaps, workflow: WORKFLOW, canDispatch: Boolean(process.env.KNOWLEDGE_GITHUB_TOKEN),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return dbError(e); }
}

/** Admin: { action: 'reingest' } starts the GitHub workflow · { action: 'clear_gaps' } empties the question list. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const { action } = await req.json().catch(() => ({})) as { action?: string };
  if (action === 'clear_gaps') {
    try { await writeGaps([]); return NextResponse.json({ ok: true }); } catch (e) { return dbError(e); }
  }
  if (action === 'reingest') {
    const token = process.env.KNOWLEDGE_GITHUB_TOKEN;
    if (!token) return NextResponse.json({ ok: false, workflow: WORKFLOW }, { status: 409 });
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/knowledge.yml/dispatches`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'main' }), signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    return res?.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: `GitHub answered ${res?.status ?? 'nothing'}`, workflow: WORKFLOW }, { status: 502 });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
