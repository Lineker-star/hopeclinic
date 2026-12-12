/**
 * Step 3 — chunk. Builds data/knowledge/index.json (documents + searchable pieces) from the extracted pages.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chunkDoc, type KIndex } from '../../src/lib/knowledge.ts';
import { extractAll } from './extract.ts';

export const INDEX_FILE = 'data/knowledge/index.json';

export function buildIndex(): KIndex {
  const { items, report } = extractAll();
  const index: KIndex = {
    version: 1, built_at: new Date().toISOString(),
    docs: items.map(i => i.doc), chunks: items.flatMap(i => chunkDoc(i.doc, i.text)),
    report: { pages: report.pages, failed: report.failed, notCrawled: report.notCrawled },
  };
  mkdirSync('data/knowledge', { recursive: true });
  writeFileSync(INDEX_FILE, JSON.stringify(index));
  const by: Record<string, number> = {};
  for (const d of index.docs) { const k = `${d.source} ${d.lang} ${d.tags[0]}`; by[k] = (by[k] ?? 0) + 1; }
  console.table(by);
  console.log(`${index.docs.length} documents, ${index.chunks.length} pieces`);
  return index;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/knowledge/chunk.ts')) buildIndex();
