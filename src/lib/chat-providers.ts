import 'server-only';
/**
 * The two AI engines behind the assistant (Claude and Gemini), with one shape:
 * stream text through `onText`, return token usage, throw ProviderError on failure.
 * Failures are classified so the chat route can switch to the other engine and
 * skip one that is out of quota for a while.
 */
import Anthropic from '@anthropic-ai/sdk';
import { PROVIDERS, type ChatEffort, type ChatModel, type ChatProvider } from '@/lib/chatbot';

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
  return PROVIDERS.map(p => {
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
    const m = err instanceof Error ? `claude ${err instanceof Anthropic.APIError ? err.status ?? '' : ''}: ${err.message.slice(0, 250)}` : 'claude error';
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) throw new ProviderError('claude', 'auth', err.status, m);
    if (err instanceof Anthropic.RateLimitError) throw new ProviderError('claude', 'quota', 429, m);
    if (err instanceof Anthropic.APIError) {
      // 400 "credit balance is too low" → out of credit
      if (err.status === 400 && /credit|billing|balance/i.test(err.message)) throw new ProviderError('claude', 'quota', 400, m);
      throw new ProviderError('claude', err.status && err.status >= 500 ? 'busy' : 'other', err.status, m);
    }
    if (err instanceof Error && err.name === 'AbortError') throw err;
    throw new ProviderError('claude', 'busy', undefined, String(err));
  }
}

/* ── Gemini (REST, streamed as server-sent events) ── */
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

/** Short readable error text from a JSON or plain error body. */
function errText(body: string): string {
  try {
    const j = JSON.parse(body) as { error?: { message?: string } | string; message?: string };
    const m = typeof j.error === 'string' ? j.error : j.error?.message ?? j.message;
    if (m) return m.slice(0, 300);
  } catch { /* not JSON */ }
  return body.replace(/\s+/g, ' ').slice(0, 300);
}

function geminiFail(status: number, body: string): ProviderError {
  const msg = `gemini ${status}: ${errText(body)}`;
  if (status === 401 || status === 403 || (status === 400 && /API key|API_KEY_INVALID/i.test(body))) return new ProviderError('gemini', 'auth', status, msg);
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(body)) return new ProviderError('gemini', 'quota', status, msg);
  if (status >= 500) return new ProviderError('gemini', 'busy', status, msg);
  return new ProviderError('gemini', 'other', status, msg);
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

/* ── OpenAI-compatible chat (OpenRouter, Requesty, Groq, CoArena…), streamed as server-sent events ── */
export const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

function compatFail(p: ChatProvider, status: number, body: string): ProviderError {
  const msg = `${p} ${status}: ${errText(body)}`;
  if (status === 401 || status === 403) return new ProviderError(p, 'auth', status, msg);
  if (status === 402 || status === 429 || /quota|rate.?limit|credit|insufficient/i.test(body)) return new ProviderError(p, 'quota', status, msg);
  if (status >= 500 || status === 408) return new ProviderError(p, 'busy', status, msg);
  return new ProviderError(p, 'other', status, msg);
}

export async function streamCompat(p: ChatProvider, key: string, baseUrl: string, model: string, inp: StreamInput, onText: (t: string) => void): Promise<StreamResult> {
  const timeout = AbortSignal.timeout(55_000);
  const signal = inp.signal ? AbortSignal.any([inp.signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        ...(p === 'openrouter' ? { 'HTTP-Referer': 'https://hopeclinic.koume.org', 'X-Title': 'Hope Clinic Koume assistant' } : {}),
      },
      body: JSON.stringify({
        model,
        stream: true,
        max_tokens: 4096,
        temperature: 0.4,
        messages: [{ role: 'system', content: `${inp.system}\n\n${inp.context}` }, ...inp.turns],
        stream_options: { include_usage: true },
      }),
      signal,
    });
  } catch (err) {
    if (inp.signal?.aborted) throw err;
    throw new ProviderError(p, 'busy', undefined, `${p}: ${String(err).slice(0, 200)}`);
  }
  if (!res.ok || !res.body) throw compatFail(p, res.status, await res.text().catch(() => ''));

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let input = 0; let output = 0; let refused = false; let any = false;
  type Chunk = {
    choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
    error?: { code?: number | string; message?: string };
  };
  const handle = (line: string) => {
    if (!line.startsWith('data:')) return;       // ": keep-alive" comments etc.
    const data = line.slice(5).trim();
    if (!data || data === '[DONE]') return;
    let c: Chunk;
    try { c = JSON.parse(data) as Chunk; } catch { return; }
    if (c.error) {
      const code = typeof c.error.code === 'number' ? c.error.code : Number(c.error.code) || 500;
      throw compatFail(p, code, JSON.stringify({ error: c.error }));
    }
    for (const ch of c.choices ?? []) {
      const t = ch.delta?.content;
      if (t) { any = true; onText(t); }
      if (ch.finish_reason === 'content_filter') refused = true;
    }
    if (c.usage) { input = c.usage.prompt_tokens ?? input; output = c.usage.completion_tokens ?? output; }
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

/** Models an OpenAI-compatible key can use (free ones first for OpenRouter). Throws ProviderError on a bad key. */
export async function listCompatModels(p: ChatProvider, key: string, baseUrl: string): Promise<{ id: string; label: string }[]> {
  const res = await fetch(`${baseUrl}/models`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw compatFail(p, res.status, await res.text().catch(() => ''));
  const d = await res.json() as { data?: { id: string; name?: string; pricing?: { prompt?: string; completion?: string } }[] };
  const free = (m: { id: string; pricing?: { prompt?: string; completion?: string } }) => m.id.endsWith(':free') || (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0 && m.pricing?.prompt !== undefined);
  const list = (d.data ?? []).map(m => ({ id: m.id, label: `${m.name ?? m.id}${p === 'openrouter' && free(m) ? ' — free' : ''}`, free: free(m) }));
  list.sort((a, b) => Number(b.free) - Number(a.free) || a.id.localeCompare(b.id));
  const out = list.map(({ id, label }) => ({ id, label }));
  if (p === 'openrouter' && !out.some(m => m.id === 'openrouter/free')) out.unshift({ id: 'openrouter/free', label: 'Free models router (picks a free model automatically) — free' });
  return out.slice(0, 400);
}

/** OpenRouter: check a key (GET /key works for any valid key, even with no credit). */
export async function checkOpenRouterKey(key: string): Promise<void> {
  const res = await fetch(`${OPENROUTER_BASE}/key`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw compatFail('openrouter', res.status, await res.text().catch(() => ''));
}
