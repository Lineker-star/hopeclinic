/**
 * Asks the assistant the questions of eval.json and checks each answer.
 *   npm run knowledge:eval -- --url http://localhost:3000 [--only fr|en] [--from 10] [--count 10] [--out answers.json]
 * Counts against the visitor's daily message limit, so run it in parts against production.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { detectLang } from '../../src/lib/knowledge.ts';

interface Case { q: string; lang?: 'fr'; must: string[]; mustNot?: string[]; source?: string; urgent?: boolean }
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const url = (arg('--url') ?? 'https://hopeclinic.koume.org').replace(/\/$/, '');
const all = JSON.parse(readFileSync('scripts/knowledge/eval.json', 'utf8')) as Case[];
const from = Number(arg('--from') ?? 0);
const cases = all.filter(c => !arg('--only') || (c.lang ?? 'en') === arg('--only')).slice(from, from + Number(arg('--count') ?? all.length));

const out: object[] = []; let failed = 0;
for (const c of cases) {
  const problems: string[] = [];
  let answer = ''; let sources: { n: number; url: string }[] = []; let urgent = false;
  const t0 = Date.now(); let first = 0;
  try {
    const res = await fetch(`${url}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(70_000),
      body: JSON.stringify({ visitorId: 'knowledge-eval', lang: c.lang ?? 'en', page: '/', channel: 'web', save: false, messages: [{ role: 'user', content: c.q }] }),
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    let buf = ''; const dec = new TextDecoder();
    for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) {
      buf += dec.decode(part, { stream: true });
      for (let nl; (nl = buf.indexOf('\n')) >= 0; buf = buf.slice(nl + 1)) {
        if (!buf.slice(0, nl).trim()) continue;
        const ev = JSON.parse(buf.slice(0, nl)) as { t: string; v?: string; urgent?: boolean; sources?: typeof sources };
        if (ev.t === 'start') urgent = Boolean(ev.urgent);
        if (ev.t === 'd') { first ||= Date.now() - t0; answer += ev.v ?? ''; }
        if (ev.t === 's') sources = ev.sources ?? [];
      }
    }
    for (const m of c.must) if (!new RegExp(m, 'i').test(answer)) problems.push(`missing /${m}/`);
    for (const m of c.mustNot ?? []) if (new RegExp(m, 'i').test(answer)) problems.push(`contains /${m}/`);
    if (!sources.length && /\[(\d{1,2}|booking|clinic[^\]]*)\](?!\()/i.test(answer)) problems.push('stray source marks');
    if (c.urgent && !urgent) problems.push('not marked urgent');
    if (c.source && !sources.some(s => s.url.includes(c.source!))) problems.push(`no source from ${c.source}`);
    if (detectLang(answer) && detectLang(answer) !== (c.lang ?? 'en')) problems.push('wrong language');
  } catch (e) { problems.push(String(e)); }
  if (problems.length) failed++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${String(first).padStart(6)} ms  ${c.q}${problems.length ? `\n       ${problems.join('; ')}` : ''}`);
  out.push({ q: c.q, ok: !problems.length, problems, answer, sources });
}
if (arg('--out')) writeFileSync(arg('--out')!, JSON.stringify(out, null, 1));
console.log(`${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
