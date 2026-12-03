export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { isValidEmail } from '@/lib/utils';
import { isHoneypotTripped } from '@/lib/validation';

/** Newsletter sign-ups land in the admin "Messages" inbox (filter: Newsletter). */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  if (isHoneypotTripped(body)) return NextResponse.json({ success: true });
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 160);
  if (!isValidEmail(email)) return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
  try {
    const { data: existing } = await supabaseAdmin.from('contact_messages')
      .select('id').eq('email', email).eq('subject', 'Newsletter Subscription').limit(1);
    if (existing && existing.length) return NextResponse.json({ success: true, already: true });
    const { error } = await supabaseAdmin.from('contact_messages').insert({
      name: 'Newsletter subscriber', email, subject: 'Newsletter Subscription',
      message: `Please add ${email} to the Hope Clinic newsletter.`, language: String(body.language ?? 'en').slice(0, 5),
    });
    if (error) return dbError(error);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
