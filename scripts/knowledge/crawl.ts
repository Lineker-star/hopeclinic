/**
 * Step 1 — crawl. `npm run knowledge:crawl [-- --limit 20] [-- --site ztf_foundation]`
 * Opens each public page in headless Chromium (the sites are client-rendered), one page at a
 * time, at most one per second, and saves the clean text to data/knowledge/raw/*.json.
 * Pages whose text did not change keep their snapshot (see content_hash in extract.ts).
 */
import { chromium, type BrowserContext, type Page } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BLOCK_TYPES, BLOCK_URL, DELAY_MS, NOT_CRAWLED, SITES, SKIP, USER_AGENT, type Site } from './sources.ts';

export interface RawPage {
  source: string; url: string; kind: 'page' | 'article' | 'faq' | 'event';
  requestedLang: 'en' | 'fr'; title: string; text: string; author?: string; published?: string; category?: string; crawled_at: string;
}
const OUT = 'data/knowledge/raw';
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const limit = Number(arg('--limit')) || Infinity;
const articlesOnly = process.argv.includes('--articles'); // with --site: skip its main pages
const only = arg('--site'); // crawl one site again and keep the others' snapshots
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** robots.txt rules for "User-agent: *" */
async function disallowed(origin: string): Promise<string[]> {
  const res = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': USER_AGENT } });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`robots.txt answered ${res.status}: not crawling`);
  const out: string[] = []; let mine = false; let prevAgent = false;
  for (const raw of (await res.text()).split('\n')) {
    const [k, ...v] = raw.replace(/#.*/, '').split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'user-agent') { mine = (prevAgent && mine) || val === '*' || /hopeclinic/i.test(val); prevAgent = true; continue; }
    if (key) prevAgent = false;
    if (mine && key === 'disallow' && val) out.push(val);
  }
  return out;
}

/** Main text of the rendered page, with "#" headings and "-" list items; menus, forms and comments removed. */
function readPage(): { title: string; text: string; ld: string[]; links: string[]; lang: string } {
  const root = document.querySelector('main') ?? document.body;
  const links = [...root.querySelectorAll('a[href]')].map(a => (a as HTMLAnchorElement).href).filter(h => typeof h === 'string' && h.startsWith('http'));
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent ?? '');
  const out: string[] = [];
  const BLOCK = new Set(['P', 'DIV', 'SECTION', 'ARTICLE', 'LI', 'BLOCKQUOTE', 'TD', 'TH', 'DD', 'DT', 'FIGCAPTION', 'UL', 'OL', 'TABLE', 'TR', 'BR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
  let buf = '';
  const flush = (pre = '') => { const t = buf.replace(/\s+/g, ' ').trim(); buf = ''; if (t) out.push(pre + t); };
  const walk = (n: Node) => {
    if (n.nodeType === 3) { buf += n.textContent ?? ''; return; }
    if (n.nodeType !== 1) return;
    const e = n as HTMLElement;
    if (/^(SCRIPT|STYLE|NAV|HEADER|FOOTER|FORM|SVG|BUTTON|INPUT|SELECT|TEXTAREA|IFRAME|NOSCRIPT|ASIDE|DIALOG)$/i.test(e.tagName) && !(e.tagName === 'HEADER' && e.querySelector('h1'))) return;
    if (e.getAttribute('aria-hidden') === 'true' || /^(dialog|navigation|menu)$/.test(e.getAttribute('role') ?? '')) return;
    if (!BLOCK.has(e.tagName)) { e.childNodes.forEach(walk); return; }
    flush();
    const h = /^H([1-6])$/.exec(e.tagName);
    if (h) { buf = e.innerText; flush(`${'#'.repeat(Number(h[1]))} `); return; }
    e.childNodes.forEach(walk);
    flush(e.tagName === 'LI' ? '- ' : '');
  };
  walk(root);
  return { title: document.querySelector('h1')?.innerText.trim() || document.title, text: out.join('\n'), ld, links, lang: document.documentElement.lang };
}

async function open(ctx: BrowserContext, url: string): Promise<{ page: Page; data: ReturnType<typeof readPage> }> {
  for (let attempt = 0; ; attempt++) {
    const page = await ctx.newPage();
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      if (res && (res.status() === 429 || res.status() >= 500)) throw new Error(`HTTP ${res.status()}`);
      // Ready when the text has stopped changing for 2 s (max 20 s)
      let last = ''; let stable = 0;
      for (let i = 0; i < 40 && stable < 4; i++) {
        await page.waitForTimeout(500);
        const t = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText);
        if (t === last && t.length > 200) stable++; else stable = 0;
        last = t;
      }
      return { page, data: await page.evaluate(readPage) };
    } catch (e) {
      await page.close();
      if (attempt >= 2) throw e;
      await sleep(5000 * 3 ** attempt); // back off: 5 s, 15 s
    }
  }
}

async function main() {
  if (!only) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctxs: Record<'en' | 'fr', BrowserContext> = {} as never;
  for (const [l, locale] of [['en', 'en-GB'], ['fr', 'fr-FR']] as const) {
    const c = await browser.newContext({ userAgent: USER_AGENT, locale, serviceWorkers: 'block' });
    await c.route('**/*', r => (BLOCK_URL.test(r.request().url()) || BLOCK_TYPES.has(r.request().resourceType()) ? r.abort() : r.continue()));
    ctxs[l] = c;
  }
  const report = `${OUT}/_report.json`;
  const old = only && existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) as { failed: { url: string; error: string }[] } : { failed: [] };
  const failed = old.failed.filter(f => !SITES.some(x => x.id === only && f.url.startsWith(x.origin)));
  let n = 0;
  for (const site of SITES.filter(x => !only || x.id === only)) {
    try { n = await crawlSite(site, ctxs, failed, n); } catch (e) { failed.push({ url: `${site.origin}/`, error: `site not read: ${String(e).slice(0, 140)}` }); }
  }
  await browser.close();
  writeFileSync(report, JSON.stringify({ at: new Date().toISOString(), pages: n, failed, notCrawled: NOT_CRAWLED }, null, 1));
  console.log(`Saved ${n} pages, ${failed.length} skipped or failed.`);
}

async function crawlSite(site: Site, ctxs: Record<'en' | 'fr', BrowserContext>, failed: { url: string; error: string }[], n: number): Promise<number> {
  const rules = await disallowed(site.origin);
  const allowed = (p: string) => !rules.some(r => p.startsWith(r)) && !SKIP.some(r => r.test(p));
  const save = (p: RawPage) => {
    writeFileSync(`${OUT}/${createHash('sha1').update(`${p.url}|${p.requestedLang}|${p.kind}`).digest('hex').slice(0, 16)}.json`, JSON.stringify(p, null, 1));
    n++;
  };
  const now = () => new Date().toISOString();
  /** Path on this site, without the language prefix; null for other sites. */
  const path = (u: string) => {
    let x: URL; try { x = new URL(u); } catch { return null; } // pages do contain broken links
    if (x.origin !== site.origin) return null;
    const p = x.pathname.replace(/\/$/, '');
    return (site.langPath ? p.replace(/^\/(en|fr)(?=\/|$)/, '') : p) || '/';
  };

  const visit = async (p: string, lang: 'en' | 'fr', kind: RawPage['kind']): Promise<string[]> => {
    if (!allowed(p) || n >= limit) return [];
    const url = `${site.origin}${site.langPath ? `/${lang}${p === '/' ? '' : p}` : p}`;
    try {
      const { page, data } = await open(ctxs[lang], url);
      const landed = path(page.url());
      await page.close();
      if (landed !== decodeURI(p) && landed !== p) { failed.push({ url, error: `redirects to ${landed}` }); return []; }
      let title = data.title; let author; let published; let category; let text = data.text;
      for (const raw of data.ld) {
        try {
          const j = JSON.parse(raw) as Record<string, unknown>;
          if (j['@type'] === 'Article' || j['@type'] === 'BlogPosting') { title = String(j.headline ?? title); published = String(j.datePublished ?? '') || undefined; category = String(j.articleSection ?? '') || undefined; const a = j.author as { name?: string } | undefined; author = a?.name; }
          if (j['@type'] === 'FAQPage') { kind = 'faq'; text = (j.mainEntity as { name: string; acceptedAnswer: { text: string } }[]).map(q => `## ${q.name}\n${q.acceptedAnswer.text}`).join('\n'); }
        } catch { /* not ours */ }
      }
      save({ source: site.id, url, kind, requestedLang: lang, title, text, author, published, category, crawled_at: now() });
      console.log(`${String(n).padStart(4)} ${site.id} ${lang} ${p} (${text.length})`);
      return data.links;
    } catch (e) {
      failed.push({ url, error: String(e).slice(0, 160) });
      return [];
    } finally { await sleep(DELAY_MS); }
  };

  // 1. Main pages in both languages, following links to their sub-pages
  const queue = articlesOnly ? [] : [...site.pages]; const seen = new Set(queue);
  while (queue.length) {
    const p = queue.shift()!;
    const kind = /^\/events/.test(p) ? 'event' : /^\/blog\/./.test(p) ? 'article' : 'page';
    const links = [...await visit(p, 'en', kind), ...await visit(p, 'fr', kind)];
    for (const l of links) { const q = path(l); if (q && site.follow.test(q) && !seen.has(q)) { seen.add(q); queue.push(q); } }
  }

  // 2. Articles from the sitemap, and the extra sitemaps named in robots.txt (each is written in one language)
  if (site.sitemap && site.article) {
    const article = site.article;
    const get = async (u: string) => (await fetch(u, { headers: { 'User-Agent': USER_AGENT } })).text();
    const extra = [...(await get(`${site.origin}/robots.txt`)).matchAll(/^Sitemap:\s*(\S*generate-sitemap\S*)/gim)].map(m => m[1]);
    const urls: string[] = [];
    for (const u of [site.sitemap, ...extra]) {
      try { urls.push(...[...(await get(u)).matchAll(/<loc>([^<]+)/g)].map(m => m[1])); } catch (e) { failed.push({ url: u, error: String(e).slice(0, 160) }); }
      await sleep(DELAY_MS);
    }
    // Slugs in Chinese characters are translations we do not serve
    const articles = [...new Set(urls.map(u => { try { return path(encodeURI(decodeURI(u))); } catch { return null; } }).filter((p): p is string => Boolean(p && article.test(p) && !/%e[4-9]/i.test(p))))];
    for (const p of articles) await visit(p, 'en', 'article');
  }
  return n;
}
await main();
