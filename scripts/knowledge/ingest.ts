/**
 * Step 4 — ingest. `npm run knowledge:ingest [-- --dry]`
 * Extracts and chunks the snapshots, then sends the index to the site, which stores it in a private
 * Supabase bucket and marks pages that have disappeared as deleted. --dry stops before sending.
 */
import { gzipSync } from 'node:zlib';
import { buildIndex } from './chunk.ts';
import { embedAll } from './embed.ts';
import { post } from './remote.ts';

const index = buildIndex();
if (process.argv.includes('--dry')) process.exit(0);
const gz = gzipSync(Buffer.from(JSON.stringify(index)), { level: 9 });
console.log(`Sending ${(gz.length / 1024).toFixed(0)} KB…`);
const force = process.argv.includes('--force') ? '?force=1' : '';
console.log(await post<object>(`/api/knowledge/ingest${force}`, gz));
await embedAll();
