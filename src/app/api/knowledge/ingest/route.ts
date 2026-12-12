export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import { NextResponse } from 'next/server';
import { isAdminDbConfigured } from '@/lib/supabase';
import { mayIngest, saveIndex } from '@/lib/knowledge-server';

/** Receives the gzipped index built by scripts/knowledge/ingest.ts. Nothing is crawled here. */
export async function POST(req: Request) {
  if (!(await mayIngest(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAdminDbConfigured()) return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  try {
    const body = Buffer.from(await req.arrayBuffer());
    if (!body.length || body.length > 4_400_000) return NextResponse.json({ error: 'Empty or too large' }, { status: 413 });
    return NextResponse.json({ ok: true, ...await saveIndex(body, new URL(req.url).searchParams.get('force') === '1') });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Invalid index' }, { status: 400 });
  }
}
