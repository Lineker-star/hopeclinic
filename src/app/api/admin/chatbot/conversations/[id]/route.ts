export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError, parseId, isUuid } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';

type Params = Promise<{ id: string }>;

/** Admin: one conversation with its messages. */
export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  if (!isUuid(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const auth = await requireAdmin();
  if (auth) return auth;
  const [{ data: conv, error }, { data: messages }] = await Promise.all([
    supabaseAdmin.from('chat_conversations').select('*').eq('id', id).maybeSingle(),
    supabaseAdmin.from('chat_messages').select('id, role, content, created_at').eq('conversation_id', id).order('id').limit(500),
  ]);
  if (error) return dbError(error);
  if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const safe = { ...(conv as Record<string, unknown>) };
  delete safe.ip_hash; delete safe.visitor_id;
  return NextResponse.json({ conversation: safe, messages: messages ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Admin: mark / unmark for follow-up — body { flagged } */
export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  if (!isUuid(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const auth = await requireAdmin();
  if (auth) return auth;
  const { flagged } = await req.json() as { flagged?: boolean };
  const { error } = await supabaseAdmin.from('chat_conversations').update({ flagged: Boolean(flagged) }).eq('id', id);
  if (error) return dbError(error);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  if (!isUuid(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const auth = await requireAdmin();
  if (auth) return auth;
  const { error } = await supabaseAdmin.from('chat_conversations').delete().eq('id', id);
  if (error) return dbError(error);
  await audit('delete', 'chat_conversations', id, 'Deleted a chat conversation');
  return NextResponse.json({ ok: true });
}
