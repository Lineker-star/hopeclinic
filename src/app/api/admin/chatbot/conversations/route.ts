export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';

/**
 * Admin: chat conversations for supervision.
 *  ?filter=all|urgent|flagged|liked|disliked  &q=search text  &page=0
 * Returns { rows, total, stats } — stats cover the last 30 days.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const sp = req.nextUrl.searchParams;
  const filter = sp.get('filter') ?? 'all';
  const q = (sp.get('q') ?? '').trim().slice(0, 80);
  const page = Math.max(0, Number(sp.get('page')) || 0);
  const size = 30;
  try {
    let query = supabaseAdmin.from('chat_conversations')
      .select('id, lang, page, channel, message_count, rating, urgent, flagged, title, input_tokens, output_tokens, provider, created_at, updated_at', { count: 'exact' })
      .neq('channel', 'admin-test')
      .order('updated_at', { ascending: false })
      .range(page * size, page * size + size - 1);
    if (filter === 'urgent') query = query.eq('urgent', true);
    if (filter === 'flagged') query = query.eq('flagged', true);
    if (filter === 'liked') query = query.eq('rating', 1);
    if (filter === 'disliked') query = query.eq('rating', -1);
    if (filter === 'test') query = supabaseAdmin.from('chat_conversations')
      .select('id, lang, page, channel, message_count, rating, urgent, flagged, title, input_tokens, output_tokens, provider, created_at, updated_at', { count: 'exact' })
      .eq('channel', 'admin-test').order('updated_at', { ascending: false }).range(page * size, page * size + size - 1);
    if (q) {
      // conversations with a message containing the text
      const { data: hits } = await supabaseAdmin.from('chat_messages').select('conversation_id').ilike('content', `%${q.replace(/[%_\\]/g, '\\$&')}%`).limit(300);
      const ids = [...new Set((hits ?? []).map(h => h.conversation_id as string))];
      if (!ids.length) return NextResponse.json({ rows: [], total: 0, stats: null });
      query = query.in('id', ids.slice(0, 200));
    }
    const { data, count, error } = await query;
    if (error) return dbError(error);

    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const { data: recent } = await supabaseAdmin.from('chat_conversations')
      .select('message_count, rating, urgent, input_tokens, output_tokens, created_at, lang, provider')
      .gte('created_at', since).neq('channel', 'admin-test').limit(5000);
    const r = recent ?? [];
    const days: Record<string, number> = {};
    for (let i = 13; i >= 0; i--) days[new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10)] = 0;
    for (const c of r) { const d = String(c.created_at).slice(0, 10); if (d in days) days[d]++; }
    const stats = {
      conversations: r.length,
      messages: r.reduce((s, c) => s + (c.message_count ?? 0), 0),
      liked: r.filter(c => c.rating === 1).length,
      disliked: r.filter(c => c.rating === -1).length,
      urgent: r.filter(c => c.urgent).length,
      french: r.filter(c => c.lang === 'fr').length,
      providers: { claude: r.filter(c => c.provider === 'claude').length, gemini: r.filter(c => c.provider === 'gemini').length, offline: r.filter(c => c.provider === 'offline').length },
      input_tokens: r.reduce((s, c) => s + (c.input_tokens ?? 0), 0),
      output_tokens: r.reduce((s, c) => s + (c.output_tokens ?? 0), 0),
      daily: Object.entries(days).map(([day, n]) => ({ day, n })),
    };
    return NextResponse.json({ rows: data ?? [], total: count ?? 0, stats }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

/** Admin: delete all conversations older than N days — body { older_than_days } (0 = everything). */
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const { older_than_days } = await req.json().catch(() => ({})) as { older_than_days?: number };
  const days = Math.max(0, Math.floor(Number(older_than_days) || 0));
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  const { error, count } = await supabaseAdmin.from('chat_conversations').delete({ count: 'exact' }).lt('updated_at', cutoff);
  if (error) return dbError(error);
  await audit('delete', 'chat_conversations', null, `Deleted ${count ?? 0} conversation(s)${days ? ` older than ${days} days` : ''}`);
  return NextResponse.json({ ok: true, deleted: count ?? 0 });
}
