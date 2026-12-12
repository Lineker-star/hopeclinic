/**
 * Step 5 — embed. The server holds the AI key, so it makes the embeddings, a batch per call.
 * Only new or changed pieces are sent to the model. Search works by keywords until this is complete.
 */
import { post } from './remote.ts';

export interface EmbedResult { ok: boolean; done: number; total: number; model: string | null; wait?: number; error?: string }

export async function embedAll() {
  for (let i = 0, idle = 0; i < 120; i++) {
    const r = await post<EmbedResult>('/api/knowledge/embed');
    console.log(`embeddings ${r.done}/${r.total} ${r.model ?? ''}${r.error ? ` — ${r.error}` : ''}`);
    if (r.done >= r.total) return;
    if (!r.wait) continue;
    // Free quota used up for this minute (or this day: then the next run finishes the job)
    if (++idle > 8) { console.log('Stopping here; the next run continues.'); return; }
    await new Promise(s => setTimeout(s, r.wait! * 1000));
  }
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/knowledge/embed.ts')) await embedAll();
