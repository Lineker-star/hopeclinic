export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import { NextResponse } from 'next/server';
import { isAdminDbConfigured } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/admin/crud';
import { embedNext, mayIngest } from '@/lib/knowledge-server';

/** Embeds the next batch of new pieces; call again until done === total. */
export async function POST(req: Request) {
  if (!(await mayIngest(req)) && !(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAdminDbConfigured()) return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  try { return NextResponse.json(await embedNext()); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 }); }
}
