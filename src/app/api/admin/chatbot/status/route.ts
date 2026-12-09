export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { requireAdmin } from '@/lib/admin/crud';
import { getProviderKey, getChatbotConfig, buildKnowledge, forgetKnowledge, type KeyInfo } from '@/lib/chatbot-server';
import { coolingState, listGeminiModels } from '@/lib/chat-providers';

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
  const [claude, gemini, cfg, kb] = await Promise.all([getProviderKey('claude', true), getProviderKey('gemini', true), getChatbotConfig(), buildKnowledge()]);
  const k = (i: KeyInfo) => ({ configured: Boolean(i.key), source: i.source, hint: i.key ? `…${i.key.slice(-4)}` : null });
  let geminiModels: { id: string; label: string }[] | null = null;
  if (gemini.key && req.nextUrl.searchParams.get('models') === '1') { try { geminiModels = await listGeminiModels(gemini.key); } catch { geminiModels = null; } }
  let tables = false;
  if (isAdminDbConfigured()) {
    const { error } = await supabaseAdmin.from('chat_conversations').select('id', { head: true, count: 'exact' }).limit(1);
    tables = !error;
  }
  return NextResponse.json({
    key: k(claude),
    keys: { claude: k(claude), gemini: k(gemini) },
    cooling: coolingState(),
    primary: cfg.primary, fallback: cfg.fallback, gemini_model: cfg.gemini_model,
    geminiModels,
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
