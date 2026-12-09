export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getChatbotConfig, getProviderKey } from '@/lib/chatbot-server';
import { toPublicChat } from '@/lib/chatbot';

/** What the chat widget needs: on/off, name, greeting, suggestions (no instructions, FAQ or keys). */
export async function GET() {
  const [cfg, claude, gemini] = await Promise.all([getChatbotConfig(), getProviderKey('claude'), getProviderKey('gemini')]);
  return NextResponse.json(toPublicChat(cfg, Boolean(claude.key || gemini.key)), { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' } });
}
