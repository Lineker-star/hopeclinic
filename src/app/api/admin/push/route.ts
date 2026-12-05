export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError, requireAdmin } from '@/lib/admin/crud';
import { getAdminSession } from '@/lib/admin/auth';
import { pushToTopic } from '@/lib/push';
import { audit } from '@/lib/admin/audit';

/** Subscriber counts and announcement history. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const count = async (f: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => (await f(base())).count ?? 0;
    const base = () => supabaseAdmin.from('push_subscriptions').select('id', { count: 'exact', head: true });
    const [total, news, following, staff, french] = await Promise.all([
      count(q => q),
      count(q => q.contains('topics', ['news'])),
      count(q => q.neq('appointment_refs', '{}')),
      count(q => q.not('admin_id', 'is', null)),
      count(q => q.eq('lang', 'fr')),
    ]);
    const { data: history } = await supabaseAdmin.from('push_broadcasts').select('*').order('created_at', { ascending: false }).limit(20);
    return NextResponse.json({ total, news, following, staff, french, history: history ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

/** Send an announcement to every device subscribed to clinic news. Body: { title_en, body_en, title_fr?, body_fr?, url? } */
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const s = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
  const title_en = s(b?.title_en, 80), body_en = s(b?.body_en, 240);
  const title_fr = s(b?.title_fr, 80) || title_en, body_fr = s(b?.body_fr, 240) || body_en;
  let url = s(b?.url, 300);
  if (!title_en || !body_en) return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
  if (url && !url.startsWith('/')) {
    try { const u = new URL(url); if (u.protocol !== 'https:') url = ''; } catch { url = ''; }
  }
  try {
    const r = await pushToTopic('news', lang => ({
      title: lang === 'fr' ? title_fr : title_en,
      body: lang === 'fr' ? body_fr : body_en,
      url: url ? (url.startsWith('/') && lang === 'fr' && !url.startsWith('/fr') ? `/fr${url === '/' ? '' : url}` : url) : (lang === 'fr' ? '/fr' : '/'),
      tag: `news-${Date.now()}`,
    }));
    await supabaseAdmin.from('push_broadcasts').insert({ title: title_en, body: body_en, url: url || null, audience: 'news', sent: r.sent, failed: r.failed, sent_by: session.name });
    await audit('create', 'push_broadcasts', null, `Announcement "${title_en}" sent to ${r.sent} device(s)`);
    return NextResponse.json(r);
  } catch (e) {
    return dbError(e);
  }
}
