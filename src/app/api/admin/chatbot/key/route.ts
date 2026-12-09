export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';
import { forgetApiKey, secretRow, keyLooksValid } from '@/lib/chatbot-server';
import { listGeminiModels, listCompatModels, checkOpenRouterKey, ProviderError, clearCooling } from '@/lib/chat-providers';
import { PROVIDERS, type ChatProvider } from '@/lib/chatbot';
import { getChatbotConfig } from '@/lib/chatbot-server';

const NAME: Record<ChatProvider, string> = { claude: 'Claude (Anthropic)', gemini: 'Gemini (Google)', openrouter: 'OpenRouter', custom: 'the other AI service' };
const provider = (v: unknown): ChatProvider => (PROVIDERS.includes(v as ChatProvider) ? (v as ChatProvider) : 'claude');
const BAD: Record<ChatProvider, string> = {
  claude: 'This does not look like a Claude API key (it starts with sk-ant-).',
  gemini: 'This does not look like a Gemini API key (from aistudio.google.com).',
  openrouter: 'This does not look like an OpenRouter key (it starts with sk-or-).',
  custom: 'This does not look like an API key.',
};

/**
 * Super admin: save (POST { provider, api_key }) or remove (DELETE ?provider=) an AI key kept in the
 * private app_secrets table. Write-only: keys are never sent back to the browser.
 * ANTHROPIC_API_KEY / GEMINI_API_KEY on the host take precedence.
 */
export async function POST(req: NextRequest) {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  try {
    const body = await req.json() as { provider?: string; api_key?: string };
    const p = provider(body.provider);
    const key = typeof body.api_key === 'string' ? body.api_key.trim() : '';
    if (!keyLooksValid(p, key)) {
      return NextResponse.json({ error: BAD[p] }, { status: 400 });
    }
    // Check the key works before saving
    let models: { id: string; label: string }[] | undefined;
    try {
      if (p === 'claude') await new Anthropic({ apiKey: key }).models.list({ limit: 1 });
      else if (p === 'gemini') models = await listGeminiModels(key);
      else if (p === 'openrouter') await checkOpenRouterKey(key);
      else {
        const cfg = await getChatbotConfig();
        if (cfg.custom.base_url) models = await listCompatModels('custom', key, cfg.custom.base_url);
      }
    } catch (e) {
      const bad = (e instanceof Anthropic.APIError && (e.status === 401 || e.status === 403)) || (e instanceof ProviderError && e.kind === 'auth');
      if (bad) return NextResponse.json({ error: `${NAME[p]} rejected this key. Check it and try again.` }, { status: 400 });
      // network hiccup etc.: save anyway
    }
    const { error } = await supabaseAdmin.from('app_secrets').upsert({ key: secretRow(p), value: { api_key: key } }, { onConflict: 'key' });
    if (error) return dbError(error);
    forgetApiKey();
    clearCooling(p);
    await audit('update', 'app_secrets', secretRow(p), `Saved the ${NAME[p]} key for the AI assistant`);
    return NextResponse.json({ ok: true, hint: `…${key.slice(-4)}`, models });
  } catch (e) {
    return dbError(e);
  }
}

export async function DELETE(req: NextRequest) {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  const p = provider(req.nextUrl.searchParams.get('provider'));
  const { error } = await supabaseAdmin.from('app_secrets').delete().eq('key', secretRow(p));
  if (error) return dbError(error);
  forgetApiKey();
  await audit('delete', 'app_secrets', secretRow(p), `Removed the ${NAME[p]} key of the AI assistant`);
  return NextResponse.json({ ok: true });
}
