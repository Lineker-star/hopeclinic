import 'server-only';
/**
 * The two AI engines behind the assistant (Claude and Gemini), with one shape:
 * stream text through `onText`, return token usage, throw ProviderError on failure.
 * Failures are classified so the chat route can switch to the other engine and
 * skip one that is out of quota for a while.
 */
import Anthropic from '@anthropic-ai/sdk';
import type { ChatEffort, ChatModel, ChatProvider } from '@/lib/chatbot';

export type Turn = { role: 'user' | 'assistant'; content: string };
export interface StreamInput {
  system: string;     // long, stable part (instructions + knowledge) — cached by Claude
  context: string;    // short per-request note (date, page, language)
  turns: Turn[];
  signal?: AbortSignal;
}
export interface StreamResult { input: number; output: number; refused: boolean }

/** auth = bad key · quota = out of credit / rate limited · busy = overloaded / timeout · other */
export type FailKind = 'auth' | 'quota' | 'busy' | 'other';
export class ProviderError extends Error {
  constructor(public provider: ChatProvider, public kind: FailKind, public status?: number, msg?: string) {
    super(msg ?? `${provider} ${kind}${status ? ` (${status})` : ''}`);
  }
}

/* ── Cool-down: after quota/auth failures, skip that engine for a while (per server instance) ── */
const COOL_MS: Record<FailKind, number> = { quota: 15 * 60_000, auth: 10 * 60_000, busy: 60_000, other: 30_000 };
const cooling: Partial<Record<ChatProvider, { until: number; kind: FailKind; at: number }>> = {};
export function coolDown(p: ChatProvider, kind: FailKind) { cooling[p] = { until: Date.now() + COOL_MS[kind], kind, at: Date.now() }; }
export function isCooling(p: ChatProvider) { const c = cooling[p]; return Boolean(c && c.until > Date.now()); }
export function clearCooling(p: ChatProvider) { delete cooling[p]; }
export function coolingState() {
  const now = Date.now();
  return (['claude', 'gemini'] as ChatProvider[]).map(p => {
    const c = cooling[p];
    return { provider: p, cooling: Boolean(c && c.until > now), kind: c?.kind ?? null, minutes: c && c.until > now ? Math.ceil((c.until - now) / 60_000) : 0 };
  });
}

/* ── Claude ── */
export async function streamClaude(key: string, model: ChatModel, effort: ChatEffort, inp: StreamInput, onText: (t: string) => void): Promise<StreamResult> {
  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 55_000 });
  const fallback = model !== 'claude-haiku-5-5';
  try {
    const s = client.beta.messages.stream({
      model,
      max_tokens: 4096,
      output_config: { effort },
      system: [
        { type: 'text', text: inp.system, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: inp.context },
      ],
      messages: inp.turns,
      ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    }, { signal: inp.signal });
    for await (const ev of s) {
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') onText(ev.delta.text);
    }
    const final = await s.finalMessage();
    const u = final.usage;
    return {
      input: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
      output: u.output_tokens ?? 0,
      refused: final.stop_reason === 'refusal',
    };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) throw new ProviderError('claude', 'auth', err.status);
    if (err instanceof Anthropic.RateLimitError) throw new ProviderError('claude', 'quota', 429);
    if (err instanceof Anthropic.APIError) {
      // 400 "credit balance is too low" → out of credit
      if (err.status === 400 && /credit|billing|balance/i.test(err.message)) throw new ProviderError('claude', 'quota', 400);
      throw new ProviderError('claude', err.status && err.status >= 500 ? 'busy' : 'other', err.status);
    }
    if (err instanceof Error && err.name === 'AbortError') throw err;
    throw new ProviderError('claude', 'busy', undefined, String(err));
  }
}

/* ── Gemini (REST, streamed as server-sent events) ── */
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

function geminiFail(status: number, body: string): ProviderError {
  if (status === 401 || status === 403 || (status === 400 && /API key|API_KEY_INVALID/i.test(body))) return new ProviderError('gemini', 'auth', status);
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(body)) return new ProviderError('gemini', 'quota', status);
  if (status >= 500) return new ProviderError('gemini', 'busy', status);
  return new ProviderError('gemini', 'other', status, `gemini ${status}: ${body.slice(0, 200)}`);
}

export async function streamGemini(key: string, model: string, inp: StreamInput, onText: (t: string) => void): Promise<StreamResult> {
  const timeout = AbortSignal.timeout(55_000);
  const signal = inp.signal ? AbortSignal.any([inp.signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch(`${GEMINI}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `${inp.system}\n\n${inp.context}` }] },
        contents: inp.turns.map(t => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
        generationConfig: { maxOutputTokens: 4096, temperature: 0.4 },
      }),
      signal,
    });
  } catch (err) {
    if (inp.signal?.aborted) throw err;
    throw new ProviderError('gemini', 'busy', undefined, String(err));
  }
  if (!res.ok || !res.body) throw geminiFail(res.status, await res.text().catch(() => ''));

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let input = 0; let output = 0; let refused = false; let any = false;
  type Chunk = {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    promptFeedback?: { blockReason?: string };
    error?: { code?: number; message?: string };
  };
  const handle = (line: string) => {
    if (!line.startsWith('data:')) return;
    let c: Chunk;
    try { c = JSON.parse(line.slice(5).trim()) as Chunk; } catch { return; }
    if (c.error) throw geminiFail(c.error.code ?? 500, c.error.message ?? '');
    if (c.promptFeedback?.blockReason) refused = true;
    const cand = c.candidates?.[0];
    for (const p of cand?.content?.parts ?? []) {
      if (p.text && !p.thought) { any = true; onText(p.text); }
    }
    if (cand?.finishReason && /SAFETY|PROHIBITED|BLOCKLIST|RECITATION/.test(cand.finishReason)) refused = true;
    if (c.usageMetadata) { input = c.usageMetadata.promptTokenCount ?? input; output = c.usageMetadata.candidatesTokenCount ?? output; }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, nl).replace(/\r$/, '')); buf = buf.slice(nl + 1); }
  }
  if (buf) handle(buf);
  if (!any && !refused) refused = true;
  return { input, output, refused };
}

/** Models a Gemini key can use for chat (for the admin picker); throws ProviderError on a bad key. */
export async function listGeminiModels(key: string): Promise<{ id: string; label: string }[]> {
  const res = await fetch(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw geminiFail(res.status, await res.text().catch(() => ''));
  const d = await res.json() as { models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[] };
  return (d.models ?? [])
    .filter(m => m.supportedGenerationMethods?.includes('generateContent') && /gemini/i.test(m.name) && !/embedding|image|tts|audio|live|vision/i.test(m.name))
    .map(m => ({ id: m.name.replace(/^models\//, ''), label: m.displayName ?? m.name }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
