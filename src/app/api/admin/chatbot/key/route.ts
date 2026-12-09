export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';
import { forgetApiKey } from '@/lib/chatbot-server';

/**
 * Super admin: save (POST { api_key }) or remove (DELETE) the Claude API key kept in the
 * private app_secrets table. Write-only: the key is never sent back to the browser.
 * The ANTHROPIC_API_KEY environment variable, when set on the host, takes precedence.
 */
export async function POST(req: NextRequest) {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  try {
    const { api_key } = await req.json() as { api_key?: string };
    const key = typeof api_key === 'string' ? api_key.trim() : '';
    if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) {
      return NextResponse.json({ error: 'This does not look like a Claude API key (it starts with sk-ant-).' }, { status: 400 });
    }
    // Check it works before saving (a tiny request: lists one model).
    try {
      await new Anthropic({ apiKey: key }).models.list({ limit: 1 });
    } catch (e) {
      const status = e instanceof Anthropic.APIError ? e.status : undefined;
      if (status === 401 || status === 403) return NextResponse.json({ error: 'Anthropic rejected this key. Check it and try again.' }, { status: 400 });
      // network hiccup etc.: save anyway
    }
    const { error } = await supabaseAdmin.from('app_secrets').upsert({ key: 'anthropic', value: { api_key: key } }, { onConflict: 'key' });
    if (error) return dbError(error);
    forgetApiKey();
    await audit('update', 'app_secrets', 'anthropic', 'Saved the AI assistant API key');
    return NextResponse.json({ ok: true, hint: `…${key.slice(-4)}` });
  } catch (e) {
    return dbError(e);
  }
}

export async function DELETE() {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  const { error } = await supabaseAdmin.from('app_secrets').delete().eq('key', 'anthropic');
  if (error) return dbError(error);
  forgetApiKey();
  await audit('delete', 'app_secrets', 'anthropic', 'Removed the AI assistant API key');
  return NextResponse.json({ ok: true });
}
