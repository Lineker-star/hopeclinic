export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin/crud';
import { getChatbotConfig, getProviderKey } from '@/lib/chatbot-server';
import { streamClaude, streamGemini, streamCompat, OPENROUTER_BASE, ProviderError, clearCooling, type StreamInput } from '@/lib/chat-providers';
import { PROVIDERS, type ChatProvider } from '@/lib/chatbot';

/** Admin: send one short question to one engine with the saved settings — { provider } → { ok, seconds, firstSeconds, text | error }. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const { provider } = await req.json().catch(() => ({})) as { provider?: string };
  const p = PROVIDERS.includes(provider as ChatProvider) ? (provider as ChatProvider) : null;
  if (!p) return NextResponse.json({ ok: false, error: 'Unknown engine' }, { status: 400 });
  const [cfg, k] = await Promise.all([getChatbotConfig(), getProviderKey(p, true)]);
  if (!k.key) return NextResponse.json({ ok: false, error: 'No key saved for this engine.' });
  if (p === 'custom' && (!cfg.custom.base_url || !cfg.custom.model)) return NextResponse.json({ ok: false, error: 'Set the API address and the model in Settings, then save.' });
  const model = p === 'claude' ? cfg.model : p === 'gemini' ? cfg.gemini_model : p === 'openrouter' ? cfg.openrouter_model : cfg.custom.model;

  const t0 = Date.now();
  let first = 0; let text = '';
  const input: StreamInput = {
    system: 'You are the assistant of Hope Clinic Koumé in Bertoua, Cameroon. Answer in two short sentences.',
    context: 'This is a connection test from the clinic admin.',
    turns: [{ role: 'user', content: 'A child has a fever of 39°C. What should the parents do first?' }],
    signal: AbortSignal.timeout(30_000),
  };
  const onText = (t: string) => { if (!first) first = Date.now() - t0; text += t; };
  try {
    if (p === 'claude') await streamClaude(k.key, cfg.model, cfg.effort, input, onText);
    else if (p === 'gemini') await streamGemini(k.key, cfg.gemini_model, input, onText);
    else if (p === 'openrouter') await streamCompat('openrouter', k.key, OPENROUTER_BASE, cfg.openrouter_model, input, onText);
    else await streamCompat('custom', k.key, cfg.custom.base_url, cfg.custom.model, input, onText);
    if (!text.trim()) return NextResponse.json({ ok: false, model, seconds: (Date.now() - t0) / 1000, error: 'The model answered with no text. Try another model.' });
    clearCooling(p);
    return NextResponse.json({ ok: true, model, seconds: (Date.now() - t0) / 1000, firstSeconds: first / 1000, text: text.slice(0, 400) });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError' || /aborted|timeout/i.test(e.message));
    return NextResponse.json({
      ok: false, model, seconds: (Date.now() - t0) / 1000,
      error: timeout && !text ? 'No answer within 30 seconds — this model does not respond on this key. Pick another model.' : e instanceof ProviderError ? e.message : String(e).slice(0, 300),
    });
  }
}
