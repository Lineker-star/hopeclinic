export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getChatbotConfig, getApiKey } from '@/lib/chatbot-server';
import { toPublicChat } from '@/lib/chatbot';

/** What the chat widget needs: on/off, name, greeting, suggestions (no instructions, FAQ or keys). */
export async function GET() {
  const [cfg, key] = await Promise.all([getChatbotConfig(), getApiKey()]);
  return NextResponse.json(toPublicChat(cfg, Boolean(key.key)), { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' } });
}
