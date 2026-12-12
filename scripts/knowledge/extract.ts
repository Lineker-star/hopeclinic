/**
 * Step 2 — extract. Turns raw snapshots into clean documents: drops site furniture, placeholders,
 * empty pages, duplicates and languages other than English and French.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { contentHash, detectLang, dropInjections, sanitize, type KDoc, type KLang } from '../../src/lib/knowledge.ts';
import type { RawPage } from './crawl.ts';

const RAW = 'data/knowledge/raw';
export interface Extracted { doc: KDoc; text: string }

/** Lines that are buttons, counters or decoration, not content. */
const NOISE = /^(?:0\d|\d|[\s.,+%/–-]{1,8}|.|["“”⭐💙]+|read about .*|lire sur .*|learn more|read more.*|en savoir plus|explore more|view all|voir tout|back to .*|retour .*|get in touch.*|share|copy link|loading.*|chargement.*|skip to .*|scroll down|subscribe|s.abonner|newsletter|want to go deeper\?|download .*pdf.*|télécharger .*pdf.*|support us|support our work|minutes? read|\d+ min(?:utes?)?(?: read| de lecture)?|[\d.,k]+ views|cmfionline|share this article|quick read|upcoming|global|recurring|à venir|récurrent|total|this month|ce mois|upcoming events|événements à venir)$/i;
const PLACEHOLDER = /something exciting is coming|quelque chose de passionnant arrive|section not found|section introuvable|page could not be found/i;

export function cleanPage(raw: string, kind: RawPage['kind'] = 'page'): string {
  const seen = new Set<string>(); const out: string[] = [];
  let lines = sanitize(raw).split('\n').map(l => l.replace(/[⭐💙]/gu, '').trim());
  if (kind === 'article') { // keep the article itself: no category bar above, no tags below
    const start = lines.findIndex(l => /^# /.test(l)); const end = lines.findIndex((l, i) => i > start && /^(#+ )?(related topics|sujets (connexes|liés)|share this article)/i.test(l));
    lines = lines.slice(Math.max(0, start), end > 0 ? end : undefined);
  }
  if (kind === 'event') { // the date is printed above the title it belongs to: move it below
    for (let i = 0, date = ''; i < lines.length; i++) {
      const d = /^(\d{1,2})\s*([A-Za-zéû]{3,9}\.?)\s+(\d{4})$/.exec(lines[i]);
      if (d) { date = `${d[1]} ${d[2]} ${d[3]}`; lines[i] = ''; } else if (date && /^### /.test(lines[i])) { lines[i] = `## ${lines[i].slice(4)}\nStarts: ${date}.`; date = ''; }
    }
    lines = lines.join('\n').split('\n').filter(l => !/^(prayer|prière|conference|conférence|cameroon)$/i.test(l));
  }
  for (const line of lines) {
    const body = line.replace(/^#{1,6}\s+|^- /, '');
    if (!body || NOISE.test(body)) continue;
    // The same card repeated on one page (carousels, mobile + desktop copies)
    if (body.length > 25) { if (seen.has(body)) continue; seen.add(body); }
    out.push(line);
  }
  return dropInjections(out.join('\n'));
}

/** Words that rule out Spanish, German, Portuguese… before choosing between English and French. */
const OTHER = /\b(der|die|das|und|nicht|ist|eine|el|los|las|una|para|está|más|não|você|della|che|sono)\b/gi;
function textLang(text: string): KLang | null {
  const words = text.split(/\s+/).length;
  if ((text.match(OTHER) ?? []).length / words > 0.04) return null;
  return detectLang(text.slice(0, 6000));
}

export function extractAll(dir = RAW): { items: Extracted[]; report: { at: string; pages: number; failed: { url: string; error: string }[]; notCrawled: { source: string; url: string; reason: string }[] } } {
  const items: Extracted[] = []; const hashes = new Set<string>(); const skipped: { url: string; error: string }[] = [];
  const report = JSON.parse(readFileSync(`${dir}/_report.json`, 'utf8'));
  const files = readdirSync(dir).filter(f => !f.startsWith('_'));
  const pages = files.map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as RawPage).sort((a, b) => a.url.localeCompare(b.url) || a.requestedLang.localeCompare(b.requestedLang));
  for (const p of pages) {
    const text = cleanPage(p.text, p.kind);
    const prose = text.split('\n').some(l => !l.startsWith('#') && l.length > 80); // else only a menu
    if (PLACEHOLDER.test(text) || text.length < 220 || !prose) { skipped.push({ url: p.url, error: 'no real content on the page' }); continue; }
    const lang = textLang(text);
    if (!lang) { skipped.push({ url: p.url, error: 'not in English or French' }); continue; }
    const h = contentHash(text);
    if (hashes.has(h)) continue; // same text shown in both language versions
    hashes.add(h);
    // A French address that still shows English text: keep only the English page
    if (p.requestedLang === 'fr' && lang === 'en' && pages.some(q => q !== p && q.requestedLang === 'en' && (q.url === p.url || q.url === p.url.replace('/fr', '/en')))) continue;
    const title = sanitize(p.title).replace(/\s+/g, ' ').replace(/ \| .*$/, '').slice(0, 160);
    items.push({
      text,
      doc: {
        id: `${p.source}-${contentHash(`${p.url}|${lang}`)}`, source: p.source as KDoc['source'], url: p.url, title, author: p.author && !/^cmfi ?online$/i.test(p.author) ? p.author : undefined, lang,
        tags: [p.kind, ...(p.category ? [p.category.toLowerCase()] : [])], access: 'public_page', content_hash: h, crawled_at: p.crawled_at, published: p.published,
      },
    });
  }
  return { items, report: { ...report, failed: [...new Map([...report.failed, ...skipped].map((f: { url: string; error: string }) => [f.url, f])).values()] } };
}
