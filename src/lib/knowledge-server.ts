import 'server-only';
/**
 * Ministry knowledge on the server: storage (private Supabase bucket, no SQL migration needed),
 * embeddings (with the Gemini key the assistant already uses), and the search used by the chat.
 * The hand-checked pages in data/knowledge/curated*.md are always included, so the assistant can
 * answer the basics even when the bucket or the AI key is missing.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { getProviderKey } from '@/lib/chatbot-server';
import { anonymize, buildSearcher, parseCurated, search, type Hit, type KChunk, type KDoc, type KIndex, type KLang, type Searcher } from '@/lib/knowledge';

const BUCKET = 'hope-clinic-knowledge';
const INDEX = 'index.json.gz';
const VECTORS = 'vectors.json.gz';
export interface Vectors { model: string; dims: number; v: Record<string, string> }

/* ───────────── Storage ───────────── */

async function read<T>(file: string): Promise<T | null> {
  if (!isAdminDbConfigured()) return null;
  // The nonce avoids a stale copy from the storage CDN
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(file, { cacheNonce: String(Date.now()) }, { cache: 'no-store' });
  if (error || !data) return null;
  try { return JSON.parse(gunzipSync(Buffer.from(await data.arrayBuffer())).toString('utf8')) as T; } catch { return null; }
}
async function write(file: string, value: unknown) {
  const body = gzipSync(Buffer.from(JSON.stringify(value)));
  const up = () => supabaseAdmin.storage.from(BUCKET).upload(file, body, { contentType: 'application/gzip', upsert: true, cacheControl: '0' });
  let { error } = await up();
  if (error && /not found/i.test(error.message)) {
    await supabaseAdmin.storage.createBucket(BUCKET, { public: false });
    ({ error } = await up());
  }
  if (error) throw new Error(`storage: ${error.message}`);
}
export const readIndex = () => read<KIndex>(INDEX);
export const readVectors = () => read<Vectors>(VECTORS);

let curated: Promise<{ docs: KDoc[]; chunks: KChunk[] }> | null = null;
export function readCurated() {
  curated ??= (async () => {
    const dir = join(process.cwd(), 'data', 'knowledge');
    const parts = await Promise.all(([['curated.md', 'en'], ['curated.fr.md', 'fr']] as const).map(async ([f, l]) => parseCurated(await readFile(join(dir, f), 'utf8'), l)));
    return { docs: parts.flatMap(p => p.docs), chunks: parts.flatMap(p => p.chunks) };
  })().catch(e => { curated = null; console.error('[knowledge] curated pages', e); return { docs: [], chunks: [] }; });
  return curated;
}

/* ───────────── Search ───────────── */

let cache: { at: number; s: Searcher } | null = null;
let loading: Promise<Searcher> | null = null;
export const forgetIndex = () => { cache = null; answers.clear(); };

async function load(): Promise<Searcher> {
  const [c, idx, vec] = await Promise.all([readCurated(), readIndex().catch(() => null), readVectors().catch(() => null)]);
  const s = buildSearcher({
    version: 1, built_at: idx?.built_at ?? '', docs: [...c.docs, ...(idx?.docs ?? [])], chunks: [...c.chunks, ...(idx?.chunks ?? [])],
    model: vec?.model, dims: vec?.dims, vectors: vec?.v,
  });
  cache = { at: Date.now(), s };
  return s;
}
/** The search index: kept in memory 10 minutes, then refreshed in the background. */
async function searcher(): Promise<Searcher> {
  if (cache && Date.now() - cache.at < 600_000) return cache.s;
  loading ??= load().finally(() => { loading = null; });
  return cache ? (void loading.catch(() => {}), cache.s) : loading;
}

const queryVectors = new Map<string, number[]>();
export async function findKnowledge(question: string, lang: KLang, k = 7): Promise<{ hits: Hit[]; confidence: number }> {
  const s = await searcher();
  let qv: number[] | null = null;
  if (s.index.model && s.vec.some(Boolean)) {
    const key = question.toLowerCase().slice(0, 500);
    qv = queryVectors.get(key) ?? null;
    if (!qv) {
      // The meaning search must never slow the answer down: 1.5 s, then keywords alone
      qv = (await embed([question.slice(0, 1500)], 'RETRIEVAL_QUERY', s.index.model, s.index.dims ?? 768, 1500).catch(() => null))?.[0] ?? null;
      if (qv) { if (queryVectors.size > 300) queryVectors.clear(); queryVectors.set(key, qv); }
    }
  }
  return search(s, question, { k, lang, queryVector: qv });
}

/* ───────────── Embeddings (Gemini, multilingual) ───────────── */

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const DIMS = 768;
class QuotaError extends Error {}

async function embed(texts: string[], taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY', model: string, dims: number, timeout = 30_000): Promise<number[][]> {
  const { key } = await getProviderKey('gemini');
  if (!key) throw new Error('No Gemini key');
  const res = await fetch(`${GEMINI}/models/${encodeURIComponent(model)}:batchEmbedContents`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(timeout),
    body: JSON.stringify({ requests: texts.map(t => ({ model: `models/${model}`, content: { parts: [{ text: t }] }, taskType, outputDimensionality: dims })) }),
  });
  if (res.status === 429) throw new QuotaError('The free quota for this minute or day is used up');
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)}`);
  const d = await res.json() as { embeddings?: { values: number[] }[] };
  if (d.embeddings?.length !== texts.length) throw new Error('Gemini returned an incomplete answer');
  return d.embeddings.map(e => e.values);
}

/** The embedding model this key can use, the stable multilingual one first. */
async function pickModel(): Promise<string> {
  const { key } = await getProviderKey('gemini');
  if (!key) throw new Error('No Gemini key is saved (Admin → AI Assistant). Search works by keywords only.');
  const res = await fetch(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Gemini ${res.status}: cannot list models`);
  const d = await res.json() as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  const ids = (d.models ?? []).filter(m => m.supportedGenerationMethods?.some(x => /embed/i.test(x))).map(m => m.name.replace(/^models\//, ''));
  const best = ids.find(i => i === 'gemini-embedding-001') ?? ids.find(i => /^gemini-embedding/.test(i) && !/preview|exp/.test(i)) ?? ids.find(i => /embedding/.test(i));
  if (!best) throw new Error('This Gemini key has no embedding model');
  return best;
}
const pack = (v: number[]): string => {
  const max = Math.max(...v.map(Math.abs)) || 1;
  return Buffer.from(Int8Array.from(v, x => Math.round((x / max) * 127)).buffer).toString('base64');
};

export interface EmbedStatus { ok: boolean; done: number; total: number; model: string | null; wait?: number; error?: string }
/** Embed the next pieces that have no vector yet (up to ~35 s of work), and drop vectors of removed pieces. */
export async function embedNext(): Promise<EmbedStatus> {
  const t0 = Date.now();
  const [c, idx, old] = await Promise.all([readCurated(), readIndex(), readVectors()]);
  const docs = new Map([...c.docs, ...(idx?.docs ?? [])].map(d => [d.id, d]));
  const chunks = [...c.chunks, ...(idx?.chunks ?? [])];
  const live = new Set(chunks.map(x => x.id));
  let model = old?.model ?? null;
  const v: Record<string, string> = Object.fromEntries(Object.entries(old?.v ?? {}).filter(([id]) => live.has(id)));
  const todo = chunks.filter(x => !v[x.id]);
  const status = (extra: Partial<EmbedStatus> = {}): EmbedStatus => ({ ok: true, done: Object.keys(v).length, total: live.size, model, ...extra });
  if (!todo.length) return status();
  let dirty = false; let extra: Partial<EmbedStatus> = {};
  try {
    model ??= await pickModel();
    for (let i = 0; i < todo.length && Date.now() - t0 < 35_000; i += 40) {
      const part = todo.slice(i, i + 40);
      const vec = await embed(part.map(x => `${docs.get(x.doc)?.title ?? ''}\n${x.heading}\n${x.text}`.slice(0, 7000)), 'RETRIEVAL_DOCUMENT', model, DIMS);
      part.forEach((x, n) => { v[x.id] = pack(vec[n]); });
      dirty = true;
    }
  } catch (e) {
    extra = { ok: false, wait: e instanceof QuotaError ? 65 : 20, error: e instanceof Error ? e.message : String(e) };
  }
  if (dirty && model) { await write(VECTORS, { model, dims: DIMS, v } satisfies Vectors); forgetIndex(); }
  return status(extra);
}

/* ───────────── Ingestion ───────────── */

const isDoc = (d: unknown): d is KDoc => {
  const x = d as KDoc;
  return Boolean(x && typeof x.id === 'string' && typeof x.title === 'string' && /^https:\/\//.test(x.url) && (x.lang === 'en' || x.lang === 'fr') && ['cmfi', 'ztf_books', 'ztf_foundation', 'mercy_works', 'hopeclinic'].includes(x.source) && Array.isArray(x.tags) && typeof x.content_hash === 'string');
};
const isChunk = (c: unknown): c is KChunk => { const x = c as KChunk; return Boolean(x && typeof x.id === 'string' && typeof x.doc === 'string' && typeof x.heading === 'string' && typeof x.text === 'string' && x.text.length < 12_000); };

/** Store a new index. Pages that failed this time keep their last good copy; pages that are gone are marked deleted. */
export async function saveIndex(gz: Buffer, force: boolean) {
  const raw = JSON.parse(gunzipSync(gz, { maxOutputLength: 40_000_000 }).toString('utf8')) as KIndex;
  if (raw?.version !== 1 || !Array.isArray(raw.docs) || !Array.isArray(raw.chunks) || !raw.docs.every(isDoc) || !raw.chunks.every(isChunk)) throw new Error('Not a valid knowledge index');
  const prev = await readIndex();
  const before = prev?.docs.filter(d => !d.deleted_at).length ?? 0;
  if (!force && before > 20 && raw.docs.length < before / 2) throw new Error(`Refused: ${raw.docs.length} documents instead of ${before}. The site may have changed; check the crawl, or send again with --force.`);
  const ids = new Set(raw.docs.map(d => d.id));
  const failed = new Set(raw.report?.failed.filter(f => !/^(redirects|no real content|not in English)/.test(f.error)).map(f => f.url));
  const hashes = new Map(prev?.docs.map(d => [d.id, d.content_hash]));
  let kept = 0; let deleted = 0;
  const docs = [...raw.docs]; const chunks = [...raw.chunks];
  for (const d of prev?.docs ?? []) {
    if (ids.has(d.id)) continue;
    if (!d.deleted_at && failed.has(d.url)) { docs.push(d); chunks.push(...prev!.chunks.filter(c => c.doc === d.id)); kept++; } else {
      if (!d.deleted_at) deleted++;
      docs.push({ ...d, deleted_at: d.deleted_at ?? new Date().toISOString() });
    }
  }
  await write(INDEX, { version: 1, built_at: raw.built_at, docs, chunks, report: raw.report } satisfies KIndex);
  forgetIndex();
  return {
    documents: raw.docs.length, pieces: chunks.length, added: raw.docs.filter(d => !hashes.has(d.id)).length,
    changed: raw.docs.filter(d => hashes.has(d.id) && hashes.get(d.id) !== d.content_hash).length, kept_after_error: kept, deleted,
  };
}

/* ───────────── Who may ingest ───────────── */

const REPO = process.env.KNOWLEDGE_GITHUB_REPO || 'Lineker-star/hopeclinic';
const githubKeys = createRemoteJWKSet(new URL('https://token.actions.githubusercontent.com/.well-known/jwks'));
const sha = (s: string) => createHash('sha256').update(s).digest();

/**
 * The weekly GitHub workflow proves who it is with a short-lived token signed by GitHub: only
 * knowledge.yml on the main branch of this repository is accepted. CRON_SECRET works too, if set.
 */
export async function mayIngest(req: Request): Promise<boolean> {
  const token = /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1];
  if (!token) return false;
  const secret = process.env.CRON_SECRET;
  if (secret && timingSafeEqual(sha(token), sha(secret))) return true;
  try {
    const { payload } = await jwtVerify(token, githubKeys, { issuer: 'https://token.actions.githubusercontent.com', audience: 'hopeclinic-knowledge' });
    return payload.repository === REPO && payload.ref === 'refs/heads/main' && payload.workflow_ref === `${REPO}/.github/workflows/knowledge.yml@refs/heads/main`;
  } catch { return false; }
}

/* ───────────── Questions the sources could not answer (anonymous) ───────────── */

export interface Gap { q: string; lang: KLang; n: number; at: string }
const GAPS = 'knowledge_gaps';
export async function readGaps(): Promise<Gap[]> {
  if (!isAdminDbConfigured()) return [];
  try {
    const { data } = await supabaseAdmin.from('app_secrets').select('value').eq('key', GAPS).maybeSingle();
    const l = (data?.value as { list?: Gap[] } | null)?.list;
    return Array.isArray(l) ? l : [];
  } catch { return []; }
}
export async function writeGaps(list: Gap[]) { await supabaseAdmin.from('app_secrets').upsert({ key: GAPS, value: { list } }, { onConflict: 'key' }); }
/** Keep the question only: no visitor, no address, contact details removed. */
export async function logGap(question: string, lang: KLang) {
  if (!isAdminDbConfigured()) return;
  try {
    const q = anonymize(question);
    if (q.length < 6) return;
    const list = await readGaps();
    const same = list.find(g => g.q.toLowerCase() === q.toLowerCase());
    if (same) { same.n++; same.at = new Date().toISOString(); } else list.unshift({ q, lang, n: 1, at: new Date().toISOString() });
    await writeGaps(list.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 100));
  } catch { /* never break the chat */ }
}

/* ───────────── Answers to frequent questions (per server, 1 hour) ───────────── */

export interface CachedAnswer { at: number; text: string; sources: { n: number; title: string; url: string; site: string }[] }
const answers = new Map<string, CachedAnswer>();
export function cachedAnswer(key: string): CachedAnswer | null {
  const a = answers.get(key);
  return a && Date.now() - a.at < 3600_000 ? a : null;
}
export function rememberAnswer(key: string, a: Omit<CachedAnswer, 'at'>) {
  if (answers.size > 200) answers.delete(answers.keys().next().value!);
  answers.set(key, { ...a, at: Date.now() });
}
