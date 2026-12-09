export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import { createHash } from 'node:crypto';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/admin/crud';
import { getChatbotConfig, getProviderKey, buildKnowledge, systemPrompt, contextNote, logEngineFailure } from '@/lib/chatbot-server';
import { streamClaude, streamGemini, streamCompat, OPENROUTER_BASE, ProviderError, isCooling, coolDown, clearCooling, type StreamInput } from '@/lib/chat-providers';
import { matchFaq, looksUrgent, builtinAnswer, MAX_MESSAGE_CHARS, MAX_TURNS_SENT, type ChatLang, type ChatbotConfig, type ChatProvider } from '@/lib/chatbot';
import { DEFAULT_SITE_INFO, type SiteInfo } from '@/lib/site-settings';

let infoCache: { at: number; v: SiteInfo } | null = null;
async function siteInfo(): Promise<SiteInfo> {
  if (infoCache && Date.now() - infoCache.at < 300_000) return infoCache.v;
  let v = DEFAULT_SITE_INFO;
  if (isAdminDbConfigured()) {
    try {
      const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'site_info').maybeSingle();
      if (data?.value && typeof data.value === 'object') v = { ...DEFAULT_SITE_INFO, ...Object.fromEntries(Object.entries(data.value as Record<string, unknown>).filter(([, x]) => x !== null && x !== '')) } as SiteInfo;
    } catch { /* defaults */ }
  }
  infoCache = { at: Date.now(), v };
  return v;
}

type Turn = { role: 'user' | 'assistant'; content: string };
interface Body { conversationId?: string; visitorId?: string; messages?: Turn[]; lang?: string; page?: string; channel?: string }

/** Longest wait for an engine's first words before moving on to the next engine. */
const FIRST_TEXT_MS = 15_000;

const memRate = new Map<string, { day: string; n: number }>();
const hashIp = (ip: string) => createHash('sha256').update(`${ip}|${process.env.CHAT_SALT ?? 'hope-clinic-chat'}`).digest('hex').slice(0, 32);
const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

/** Messages sent by this visitor in the last 24 h (database when available, else this server's memory). */
async function sentToday(ipHash: string): Promise<number> {
  if (isAdminDbConfigured()) {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count, error } = await supabaseAdmin.from('chat_messages').select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash).eq('role', 'user').gte('created_at', since);
    if (!error && typeof count === 'number') return count;
  }
  const day = new Date().toISOString().slice(0, 10);
  const r = memRate.get(ipHash);
  return r && r.day === day ? r.n : 0;
}
function bumpMem(ipHash: string) {
  const day = new Date().toISOString().slice(0, 10);
  const r = memRate.get(ipHash);
  memRate.set(ipHash, { day, n: r && r.day === day ? r.n + 1 : 1 });
  if (memRate.size > 5000) memRate.clear();
}

/** Answer without the AI (no key yet, or the AI failed): admin FAQ, else the right links. */
function offlineAnswer(question: string, cfg: ChatbotConfig, lang: ChatLang, urgent: boolean, info: SiteInfo): string {
  const tel = info.emergency_phone;
  const telLink = `[${tel}](tel:${tel.replace(/\s/g, '')})`;
  const p = lang === 'fr' ? '/fr' : '';
  if (urgent) {
    return lang === 'fr'
      ? `⚠️ **Cela peut être une urgence.** Appelez tout de suite le ${telLink} ou venez directement à la clinique (ouverte 24h/24).`
      : `⚠️ **This may be an emergency.** Call ${telLink} now or come straight to the clinic (open 24/7).`;
  }
  const hit = matchFaq(question, cfg.faq, lang);
  if (hit) return hit.entry.a;
  const built = builtinAnswer(question, lang, info);
  if (built) return built;
  return lang === 'fr'
    ? `Je n’ai pas de réponse précise à cette question pour le moment. Vous pouvez :\n- [Prendre rendez-vous](${p}/booking)\n- [Voir nos services](${p}/services) ou [nos médecins](${p}/doctors)\n- Nous écrire sur [WhatsApp](https://wa.me/${info.whatsapp}) ou appeler le ${telLink}`
    : `I don’t have a precise answer to that yet. You can:\n- [Book an appointment](${p}/booking)\n- [See our services](${p}/services) or [our doctors](${p}/doctors)\n- Message us on [WhatsApp](https://wa.me/${info.whatsapp}) or call ${telLink}`;
}

export async function POST(req: Request) {
  let body: Body;
  try { body = await req.json() as Body; } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }

  const cfg = await getChatbotConfig();
  const channel = body.channel === 'app' ? 'app' : body.channel === 'admin-test' ? 'admin-test' : 'web';
  if (channel === 'admin-test' && !(await isAdminRequest())) return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!cfg.enabled && channel !== 'admin-test') return Response.json({ error: 'The assistant is turned off.' }, { status: 403 });

  const lang: ChatLang = body.lang === 'fr' ? 'fr' : 'en';
  const visitorId = typeof body.visitorId === 'string' ? body.visitorId.slice(0, 64) : '';
  const page = typeof body.page === 'string' ? body.page.slice(0, 200) : '/';
  const turns = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) }))
    .slice(-MAX_TURNS_SENT);
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const last = turns[turns.length - 1];
  if (!visitorId || !last || last.role !== 'user') return Response.json({ error: 'Invalid request' }, { status: 400 });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const ipHash = hashIp(ip);
  if (channel !== 'admin-test' && (await sentToday(ipHash)) >= cfg.daily_limit) {
    return Response.json({ error: lang === 'fr' ? 'Limite quotidienne atteinte. Réessayez demain ou appelez la clinique.' : 'Daily limit reached. Please try again tomorrow or call the clinic.' }, { status: 429 });
  }
  bumpMem(ipHash);
  const urgent = looksUrgent(last.content);

  // Conversation record (best effort: the chat works even if the tables are missing)
  const save = cfg.save_conversations && isAdminDbConfigured();
  let convId = uuid(body.conversationId);
  if (save) {
    try {
      if (convId) {
        const { data } = await supabaseAdmin.from('chat_conversations').select('id, visitor_id').eq('id', convId).maybeSingle();
        if (!data || data.visitor_id !== visitorId) convId = null;
      }
      if (!convId) {
        const { data } = await supabaseAdmin.from('chat_conversations').insert({
          visitor_id: visitorId, ip_hash: ipHash, lang, page, channel, title: last.content.slice(0, 120), urgent,
        }).select('id').single();
        convId = data?.id ?? null;
      }
      if (convId) await supabaseAdmin.from('chat_messages').insert({ conversation_id: convId, role: 'user', content: last.content, ip_hash: ipHash });
    } catch { convId = null; }
  }

  const [kc, kg, ko, kx, info] = await Promise.all([getProviderKey('claude'), getProviderKey('gemini'), getProviderKey('openrouter'), getProviderKey('custom'), siteInfo()]);
  const keys: Record<ChatProvider, string | null> = { claude: kc.key, gemini: kg.key, openrouter: ko.key, custom: cfg.custom.base_url && cfg.custom.model ? kx.key : null };
  // Engines to try, in the admin's order (only the first one if switching is off). Skip engines that
  // recently ran out of quota or had a bad key — unless that would leave nothing to try.
  const usable = cfg.order.filter(p => keys[p]);
  const candidates = cfg.fallback ? usable : usable.slice(0, 1);
  const ready = candidates.filter(p => !isCooling(p));
  const order = ready.length ? ready : candidates.slice(0, 1);
  const enc = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (o: object) => { if (!open) return; try { controller.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { open = false; } };
      send({ t: 'start', conversationId: convId, urgent });
      let answer = '';
      let usage = { input: 0, output: 0 };
      let used: ChatProvider | 'offline' = 'offline';
      const addOffline = () => {
        const sep = answer.trim() ? '\n\n' : '';
        const extra = offlineAnswer(last.content, cfg, lang, urgent, info);
        send({ t: 'd', v: sep + extra });
        answer += sep + extra;
      };

      if (order.length) {
        const kb = await buildKnowledge();
        const base = { system: systemPrompt(cfg, kb.text), context: contextNote(lang, page, channel === 'app'), turns };
        for (const p of order) {
          // Stall guard: an engine that sends no text within FIRST_TEXT_MS is dropped for the next one,
          // so a hanging model never keeps the visitor waiting for a minute.
          const guard = new AbortController();
          let stalled = false;
          const timer = setTimeout(() => { stalled = true; guard.abort(); }, FIRST_TEXT_MS);
          const input: StreamInput = { ...base, signal: AbortSignal.any([req.signal, guard.signal]) };
          const onText = (t: string) => { clearTimeout(timer); answer += t; send({ t: 'd', v: t }); };
          try {
            const r = p === 'claude' ? await streamClaude(keys.claude!, cfg.model, cfg.effort, input, onText)
              : p === 'gemini' ? await streamGemini(keys.gemini!, cfg.gemini_model, input, onText)
              : p === 'openrouter' ? await streamCompat('openrouter', keys.openrouter!, OPENROUTER_BASE, cfg.openrouter_model, input, onText)
              : await streamCompat('custom', keys.custom!, cfg.custom.base_url, cfg.custom.model, input, onText);
            usage = { input: r.input, output: r.output };
            used = p;
            clearCooling(p);
            if (r.refused || !answer.trim()) addOffline();
            break;
          } catch (err) {
            if (req.signal.aborted) break;
            if (stalled && !answer.trim()) {
              console.error(`[chat] ${p}: no answer within ${FIRST_TEXT_MS / 1000} s`);
              coolDown(p, 'busy');
              void logEngineFailure(p, { kind: 'busy', message: `No answer within ${FIRST_TEXT_MS / 1000} seconds — the model may be overloaded or unavailable on this key. Try another model.` });
              continue;
            }
            if (err instanceof ProviderError) {
              console.error(`[chat] ${err.message}`);
              if (err.kind !== 'other') coolDown(p, err.kind);
              void logEngineFailure(p, { kind: err.kind, status: err.status, message: err.message });
            } else {
              console.error('[chat] failed', err);
              void logEngineFailure(p, { kind: 'other', message: String(err) });
            }
            // Text already shown: finish with the offline links instead of starting over with the other engine
            if (answer.trim()) { used = p; addOffline(); break; }
          } finally { clearTimeout(timer); }
        }
      }
      if (!answer.trim()) addOffline();

      if (save && convId && answer) {
        try {
          await supabaseAdmin.from('chat_messages').insert({ conversation_id: convId, role: 'assistant', content: answer.slice(0, 20000) });
          const { data: c } = await supabaseAdmin.from('chat_conversations').select('message_count, input_tokens, output_tokens, urgent').eq('id', convId).single();
          await supabaseAdmin.from('chat_conversations').update({
            message_count: (c?.message_count ?? 0) + 2, input_tokens: (c?.input_tokens ?? 0) + usage.input, output_tokens: (c?.output_tokens ?? 0) + usage.output,
            urgent: Boolean(c?.urgent) || urgent, provider: used, updated_at: new Date().toISOString(),
          }).eq('id', convId);
        } catch { /* logging must never break the chat */ }
      }
      send({ t: 'end' });
      if (open) { try { controller.close(); } catch { /* client gone */ } }
    },
  });

  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}
