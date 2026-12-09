export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';

/** 👍 / 👎 on a conversation: { conversationId, visitorId, rating: 1 | -1 } */
export async function POST(req: Request) {
  try {
    const { conversationId, visitorId, rating } = await req.json() as { conversationId?: string; visitorId?: string; rating?: number };
    if (!isAdminDbConfigured() || typeof conversationId !== 'string' || typeof visitorId !== 'string' || (rating !== 1 && rating !== -1)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await supabaseAdmin.from('chat_conversations').update({ rating }).eq('id', conversationId).eq('visitor_id', visitorId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
