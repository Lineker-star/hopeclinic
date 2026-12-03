export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';

// Admin only — messages contain personal data. Public submissions go to /api/contact.
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const filter = req.nextUrl.searchParams.get('filter');
    let q = supabaseAdmin.from('contact_messages').select('*').order('created_at', { ascending: false });
    if (filter === 'UNREAD')     q = q.eq('is_read', false);
    if (filter === 'UNREPLIED')  q = q.eq('is_replied', false);
    if (filter === 'REPLIED')    q = q.eq('is_replied', true);
    if (filter === 'NEWSLETTER') q = q.eq('subject', 'Newsletter Subscription');
    const { data, error } = await q;
    if (error) return dbError(error);
    return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}
