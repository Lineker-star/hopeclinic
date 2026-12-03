export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { notifyClinicOfMessage } from '@/lib/email';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { isValidEmail } from '@/lib/utils';
import { str, isHoneypotTripped } from '@/lib/validation';

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  if (isHoneypotTripped(body)) return NextResponse.json({ success: true }, { status: 201 });

  const name = str(body.name, 120);
  const email = str(body.email, 160).toLowerCase();
  const message = str(body.message, 5000);
  if (name.length < 2 || !isValidEmail(email) || message.length < 2) {
    return NextResponse.json({ error: 'Please provide your name, a valid email and a message' }, { status: 400 });
  }
  try {
    const msg = {
      name, email,
      phone: str(body.phone, 40) || null,
      subject: str(body.subject, 120) || 'General Inquiry',
      message,
    };
    const { error } = await supabaseAdmin.from('contact_messages').insert({ ...msg, language: str(body.language, 5) || 'en' });
    if (error) return dbError(error);
    after(() => notifyClinicOfMessage(msg));
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
