export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { requireAdmin } from '@/lib/admin/crud';
import { getApiKey, getChatbotConfig, buildKnowledge, forgetKnowledge } from '@/lib/chatbot-server';

/**
 * Admin: health of the AI assistant.
 *  GET            → key configured (and where from), tables ready, model, knowledge stats
 *  GET ?preview=1 → also the full knowledge text the assistant reads
 *  POST           → rebuild the knowledge base now (after editing doctors, services…)
 */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const preview = req.nextUrl.searchParams.get('preview') === '1';
  const [key, cfg, kb] = await Promise.all([getApiKey(true), getChatbotConfig(), buildKnowledge()]);
  let tables = false;
  if (isAdminDbConfigured()) {
    const { error } = await supabaseAdmin.from('chat_conversations').select('id', { head: true, count: 'exact' }).limit(1);
    tables = !error;
  }
  return NextResponse.json({
    key: { configured: Boolean(key.key), source: key.source, hint: key.key ? `…${key.key.slice(-4)}` : null },
    tables,
    model: cfg.model,
    enabled: cfg.enabled,
    knowledge: { stats: kb.stats, chars: kb.text.length, text: preview ? kb.text : undefined },
  }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST() {
  const auth = await requireAdmin();
  if (auth) return auth;
  forgetKnowledge();
  const kb = await buildKnowledge(true);
  return NextResponse.json({ ok: true, stats: kb.stats, chars: kb.text.length });
}
