'use client';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Bot, Send, Square, RotateCcw, X, ThumbsUp, ThumbsDown, Phone, Sparkles, ShieldCheck, HandHeart, BookOpen, MessageCircle, Lock } from 'lucide-react';
import { safeHref, tidyAnswer, MAX_MESSAGE_CHARS, type ChatLang, type PublicChatConfig } from '@/lib/chatbot';

export type Source = { n: number; title: string; url: string; site: string };
export type ChatMsg = { role: 'user' | 'assistant'; content: string; sources?: Source[] };
type Stored = { conversationId: string | null; messages: ChatMsg[]; rated: 0 | 1 | -1; urgent: boolean; at: number };

const T = {
  en: {
    placeholder: 'Ask a question…', send: 'Send', stop: 'Stop', newChat: 'New conversation', close: 'Close chat',
    online: 'AI assistant · answers instantly', faqMode: 'Quick answers', thinking: 'Thinking…', slow: 'Still thinking — a detailed answer is coming…',
    helpful: 'Was this helpful?', thanks: 'Thank you for your feedback!', urgent: 'This may be an emergency.',
    call: 'Call now', error: 'Sorry, something went wrong. Please try again, or call the clinic.',
    privacy: 'Conversations may be reviewed by clinic staff to improve the service. Do not share passwords or ID numbers.',
    sources: 'Sources', pray: 'Ask for prayer',
    prayIntro: 'I would be glad to pray with you. What would you like prayer for? One word is enough, and you do not need to share private details.',
    prayTopics: ['For my health', 'For someone who is sick', 'For my family', 'For peace and strength', 'Just pray for me'],
    prayNote: 'Private: the clinic does not save this conversation. An AI service reads it only to answer you.',
    prayTeam: 'Ask our team to pray', prayText: 'Hello, I would like the Hope Spiritual Clinic team to pray with me.', end: 'Close prayer',
  },
  fr: {
    placeholder: 'Posez votre question…', send: 'Envoyer', stop: 'Arrêter', newChat: 'Nouvelle conversation', close: 'Fermer',
    online: 'Assistant IA · répond instantanément', faqMode: 'Réponses rapides', thinking: 'Réflexion…', slow: 'Je réfléchis encore — une réponse détaillée arrive…',
    helpful: 'Cette réponse vous a-t-elle aidé ?', thanks: 'Merci pour votre avis !', urgent: 'Cela peut être une urgence.',
    call: 'Appeler', error: 'Désolé, une erreur est survenue. Réessayez ou appelez la clinique.',
    privacy: 'Les conversations peuvent être relues par l’équipe de la clinique pour améliorer le service. Ne partagez ni mot de passe ni numéro d’identité.',
    sources: 'Sources', pray: 'Demander la prière',
    prayIntro: 'Je prierai volontiers avec vous. Pour quoi souhaitez-vous la prière ? Un mot suffit, et vous n’avez pas besoin de donner de détails privés.',
    prayTopics: ['Pour ma santé', 'Pour un proche malade', 'Pour ma famille', 'Pour la paix et la force', 'Priez simplement pour moi'],
    prayNote: 'Privé : la clinique n’enregistre pas cette conversation. Un service d’IA la lit seulement pour vous répondre.',
    prayTeam: 'Demander à notre équipe de prier', prayText: 'Bonjour, je souhaite que l’équipe de Hope Spiritual Clinic prie avec moi.', end: 'Fermer la prière',
  },
};

const VID_KEY = 'hc_chat_vid';
const stateKey = (channel: string) => `hc_chat_${channel}`;
const WEEK = 7 * 86_400_000;

function visitorId(): string {
  try {
    let v = localStorage.getItem(VID_KEY);
    if (!v) { v = crypto.randomUUID(); localStorage.setItem(VID_KEY, v); }
    return v;
  } catch { return 'anon-' + Math.random().toString(36).slice(2); }
}
function load(channel: string): Stored | null {
  try {
    const s = JSON.parse(localStorage.getItem(stateKey(channel)) ?? 'null') as Stored | null;
    return s && Date.now() - s.at < WEEK && Array.isArray(s.messages) ? s : null;
  } catch { return null; }
}
function persist(channel: string, s: Omit<Stored, 'at'>) {
  try { localStorage.setItem(stateKey(channel), JSON.stringify({ ...s, messages: s.messages.slice(-40), at: Date.now() })); } catch { /* full */ }
}

/* ── Safe mini-Markdown: **bold**, *italic*, [links](…), lists, headings. No HTML is ever injected. ── */
function inline(text: string, onLink: () => void, key: string, sources?: Source[]): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]{1,200})\]\(([^)\s]{1,500})\)|\s?\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]|\*([^*\s](?:[^*\n]{0,600}[^*\s])?)\*/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[4] !== undefined) {
      // [1], [2, 3]: numbers of the sources sent by the server
      if (!sources) out.push(m[0]);
      else for (const n of m[4].split(',').map(Number)) {
        const src = sources.find(x => x.n === n); const href = src && safeHref(src.url);
        if (href) out.push(<a key={`${key}c${i++}`} href={href} target="_blank" rel="noopener noreferrer" title={`${src.site} · ${src.title}`} aria-label={`${src.site}: ${src.title}`} className="align-super text-[10px] leading-none font-bold text-brand-blue-700 bg-brand-blue-50 rounded px-1 py-0.5 ml-0.5 no-underline hover:bg-brand-blue-100">{n}</a>);
      }
    } else if (m[5] !== undefined) out.push(<em key={`${key}i${i++}`}>{m[5]}</em>);
    else if (m[1] !== undefined) out.push(<strong key={`${key}b${i++}`} className="font-bold">{m[1]}</strong>);
    else {
      const href = safeHref(m[3]);
      const cls = 'font-semibold text-brand-blue-700 underline decoration-brand-blue-700/30 underline-offset-2 hover:decoration-brand-blue-700';
      if (!href) out.push(m[2]);
      else if (href.startsWith('/')) out.push(<Link key={`${key}l${i++}`} href={href} onClick={onLink} className={cls}>{m[2]}</Link>);
      else out.push(<a key={`${key}l${i++}`} href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer" className={cls}>{m[2]}</a>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Markdown({ text, onLink, sources }: { text: string; onLink: () => void; sources?: Source[] }) {
  const lines = tidyAnswer(text).replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const L = list; const k = `L${blocks.length}`;
    blocks.push(L.ordered
      ? <ol key={k} className="list-decimal pl-5 space-y-1">{L.items.map((it, j) => <li key={j}>{inline(it, onLink, `${k}-${j}`, sources)}</li>)}</ol>
      : <ul key={k} className="list-disc pl-5 space-y-1 marker:text-brand-blue-700">{L.items.map((it, j) => <li key={j}>{inline(it, onLink, `${k}-${j}`, sources)}</li>)}</ul>);
    list = null;
  };
  lines.forEach((raw, n) => {
    const line = raw.trimEnd();
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (ul || ol) {
      const ordered = Boolean(ol);
      if (list && list.ordered !== ordered) flush();
      if (!list) list = { ordered, items: [] };
      list.items.push((ul ?? ol)![1]);
      return;
    }
    flush();
    if (!line.trim()) return;
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) { if (quote[1].trim()) blocks.push(<p key={`q${n}`} className="border-l-2 border-brand-yellow-400 pl-3">{inline(quote[1], onLink, `q${n}`, sources)}</p>); return; }
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    if (h) { blocks.push(<p key={`h${n}`} className="font-bold text-brand-ink">{inline(h[1], onLink, `h${n}`, sources)}</p>); return; }
    if (/^-{3,}$/.test(line.trim())) { blocks.push(<hr key={`r${n}`} className="border-brand-blue-100" />); return; }
    blocks.push(<p key={`p${n}`}>{inline(line, onLink, `p${n}`, sources)}</p>);
  });
  flush();
  return <div className="space-y-2 break-words">{blocks}</div>;
}

interface Props {
  config: PublicChatConfig;
  lang: ChatLang;
  channel: 'web' | 'app' | 'admin-test';
  page: string;
  emergencyPhone: string;
  /** Digits only, for wa.me links. */
  whatsapp: string;
  onClose?: () => void;
  /** Called when the visitor follows a link inside the chat (the widget closes itself on phones). */
  onNavigate?: () => void;
  /** Text to send as soon as the panel opens (from a suggestion elsewhere on the site). */
  initialText?: string | null;
  className?: string;
}

export default function ChatPanel({ config, lang, channel, page, emergencyPhone, whatsapp, onClose, onNavigate, initialText, className = '' }: Props) {
  const t = T[lang];
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [rated, setRated] = useState<0 | 1 | -1>(0);
  const [urgent, setUrgent] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [praying, setPraying] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sentInitial = useRef(false);

  // Restore the last conversation (kept a week on this device)
  useEffect(() => {
    const s = load(channel);
    if (s) {
      /* eslint-disable react-hooks/set-state-in-effect -- restoring saved state after mount */
      setMessages(s.messages); setConversationId(s.conversationId); setRated(s.rated); setUrgent(s.urgent);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [channel]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: busy ? 'auto' : 'smooth' });
  }, [messages, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(async (raw: string) => {
    const text = raw.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!text || busy) return;
    const history: ChatMsg[] = [...messages, { role: 'user', content: text }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    setRated(0);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let answer = '';
    let sources: Source[] | undefined;
    const prayer = praying;
    let conv = conversationId;
    let urg = urgent;
    const show = (s: string) => setMessages([...history, { role: 'assistant', content: s, sources }]);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ conversationId, visitorId: visitorId(), messages: history.filter(m => m.content).map(({ role, content }) => ({ role, content })), lang, page, channel, private: prayer || undefined }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        answer = err.error || t.error;
        show(answer);
      } else {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
            if (!line.trim()) continue;
            try {
              const ev = JSON.parse(line) as { t: string; v?: string; conversationId?: string | null; urgent?: boolean; sources?: Source[] };
              if (ev.t === 'start') { if (ev.conversationId) conv = ev.conversationId; if (ev.urgent) { urg = true; setUrgent(true); } }
              if (ev.t === 's' && Array.isArray(ev.sources)) { sources = ev.sources; if (answer) show(answer); }
              if (ev.t === 'd' && ev.v) { answer += ev.v; show(answer); }
            } catch { /* partial line */ }
          }
        }
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) { answer = answer || t.error; show(answer); }
    }
    const final: ChatMsg[] = answer ? [...history, { role: 'assistant', content: answer, ...(sources?.length ? { sources } : {}) }] : history;
    setMessages(final);
    setConversationId(conv);
    setBusy(false);
    abortRef.current = null;
    // A prayer conversation stays on the screen only
    if (!prayer) persist(channel, { conversationId: conv, messages: final, rated: 0, urgent: urg });
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, [busy, praying, messages, conversationId, urgent, lang, page, channel, t.error]);

  useEffect(() => {
    if (initialText && !sentInitial.current) { sentInitial.current = true; void send(initialText); }
  }, [initialText, send]);

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]); setConversationId(null); setRated(0); setUrgent(false); setBusy(false); setPraying(false);
    try { localStorage.removeItem(stateKey(channel)); } catch { /* ignore */ }
    inputRef.current?.focus();
  };

  /** Start (or leave) a prayer conversation: separate from the saved one, and never stored. */
  const pray = () => {
    abortRef.current?.abort();
    setPraying(true); setConversationId(null); setUrgent(false); setRated(0); setBusy(false);
    setMessages([{ role: 'assistant', content: t.prayIntro }]);
  };
  const endPrayer = () => {
    abortRef.current?.abort();
    const s = load(channel);
    setPraying(false); setBusy(false);
    setMessages(s?.messages ?? []); setConversationId(s?.conversationId ?? null); setRated(s?.rated ?? 0); setUrgent(s?.urgent ?? false);
  };

  const rate = (r: 1 | -1) => {
    setRated(r);
    persist(channel, { conversationId, messages, rated: r, urgent });
    if (conversationId) void fetch('/api/chat/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversationId, visitorId: visitorId(), rating: r }) }).catch(() => {});
  };

  const followed = () => onNavigate?.();
  const tel = `tel:${emergencyPhone.replace(/\s/g, '')}`;
  const lastIsAnswer = !busy && messages.length > 1 && messages[messages.length - 1].role === 'assistant';

  return (
    <div className={`flex flex-col bg-surface-soft overflow-hidden ${className}`} translate="no">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-brand-blue-600 to-brand-blue-700 text-white shrink-0" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
        <span className="relative w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
          <Bot className="w-5 h-5" />
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-brand-blue-600" aria-hidden />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-bold leading-tight truncate">{config.name}</p>
          <p className="text-[11px] text-brand-blue-50 truncate">{config.ai ? t.online : t.faqMode}</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={reset} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10" aria-label={t.newChat} title={t.newChat}>
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10" aria-label={t.close}>
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {urgent && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-brand-red-500 text-white text-sm shrink-0" role="alert">
          <span className="flex-1 font-semibold">⚠️ {t.urgent}</span>
          <a href={tel} className="flex items-center gap-1.5 bg-white text-brand-red-500 font-bold text-xs px-3 py-1.5 rounded-full shrink-0"><Phone className="w-3.5 h-3.5" /> {t.call}</a>
        </div>
      )}

      {praying && (
        <div className="flex items-center gap-2 px-4 py-2 bg-brand-yellow-400 text-brand-ink text-[13px] shrink-0">
          <HandHeart className="w-4 h-4 shrink-0" /><span className="flex-1 font-semibold">{t.pray}</span>
          <button type="button" onClick={endPrayer} className="min-h-[28px] px-2.5 rounded-full bg-white/70 hover:bg-white text-xs font-bold">{t.end}</button>
        </div>
      )}

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <span className="w-7 h-7 rounded-full bg-brand-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5"><Sparkles className="w-3.5 h-3.5" /></span>
              <div className="bg-white rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[14px] leading-relaxed text-brand-ink shadow-sm border border-brand-blue-100">{config.greeting[lang]}</div>
            </div>
            <div className="flex flex-wrap gap-2 pl-9">
              {config.ministry && (
                <button type="button" onClick={pray}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-ink bg-brand-yellow-400 hover:bg-brand-yellow-300 rounded-full px-3 py-1.5 transition-colors">
                  <HandHeart className="w-3.5 h-3.5" /> {t.pray}
                </button>
              )}
              {config.suggestions[lang].map(s => (
                <button key={s} type="button" onClick={() => void send(s)}
                  className="text-left text-[13px] font-semibold text-brand-blue-700 bg-white border border-brand-blue-600/25 hover:border-brand-blue-600 hover:bg-surface-soft rounded-full px-3 py-1.5 transition-colors">
                  {s}
                </button>
              ))}
            </div>
            <p className="flex items-start gap-1.5 pl-9 text-[11px] text-brand-muted"><ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-px" />{config.disclaimer[lang]}{config.save_conversations ? ` ${t.privacy}` : ''}</p>
          </div>
        )}
        {messages.map((m, i) => (
          <Fragment key={i}>
            {m.role === 'user' ? (
              <div className="flex justify-end">
                <div className="max-w-[85%] bg-brand-blue-600 text-white rounded-2xl rounded-tr-md px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words">{m.content}</div>
              </div>
            ) : (
              <div className="flex gap-2">
                <span className="w-7 h-7 rounded-full bg-brand-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5"><Bot className="w-3.5 h-3.5" /></span>
                <div className="max-w-[88%] min-w-0 bg-white rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[14px] leading-relaxed text-brand-ink shadow-sm border border-brand-blue-100">
                  {m.content ? <Markdown text={m.content} onLink={followed} sources={m.sources} /> : (
                    <span className="flex flex-col gap-1.5 text-brand-muted" aria-label={t.thinking}>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                      </span>
                      <span className="chat-slow text-[12px]">{t.slow}</span>
                    </span>
                  )}
                  {m.sources && m.sources.length > 0 && !(busy && i === messages.length - 1) && (
                    <div className="mt-2.5 pt-2 border-t border-brand-blue-100">
                      <p className="flex items-center gap-1 text-[11px] font-bold text-brand-muted mb-1.5"><BookOpen className="w-3 h-3" /> {t.sources}</p>
                      <ul className="flex flex-wrap gap-1.5">
                        {m.sources.map(x => {
                          const href = safeHref(x.url);
                          return href && (
                            <li key={x.n} className="max-w-full">
                              <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 min-h-[28px] max-w-full rounded-full bg-brand-blue-50 hover:bg-brand-blue-100 px-2.5 py-1 text-[11px] text-brand-blue-700">
                                <span className="font-bold shrink-0">{x.n} · {x.site}</span><span className="truncate">{x.title}</span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </Fragment>
        ))}
        {praying && !busy && (
          <div className="pl-9 space-y-3">
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {t.prayTopics.map(s => (
                  <button key={s} type="button" onClick={() => void send(s)}
                    className="text-left text-[13px] font-semibold text-brand-blue-700 bg-white border border-brand-blue-600/25 hover:border-brand-blue-600 hover:bg-surface-soft rounded-full px-3 py-1.5 transition-colors">{s}</button>
                ))}
              </div>
            )}
            <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t.prayText)}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-blue-700 underline underline-offset-2"><MessageCircle className="w-3.5 h-3.5" /> {t.prayTeam} (WhatsApp)</a>
            <p className="flex items-start gap-1.5 text-[11px] text-brand-muted"><Lock className="w-3.5 h-3.5 shrink-0 mt-px" />{t.prayNote}</p>
          </div>
        )}
        {lastIsAnswer && conversationId && (
          <div className="flex items-center gap-2 pl-9 text-[12px] text-brand-muted">
            {rated ? <span>{t.thanks}</span> : (
              <>
                <span>{t.helpful}</span>
                <button type="button" onClick={() => rate(1)} className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-600" aria-label="👍"><ThumbsUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => rate(-1)} className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-50 hover:text-red-600" aria-label="👎"><ThumbsDown className="w-3.5 h-3.5" /></button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={e => { e.preventDefault(); void send(input); }} className="shrink-0 border-t border-brand-blue-100 bg-white px-3 pt-2.5" style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}>
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value.slice(0, MAX_MESSAGE_CHARS))}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); } }}
            rows={1}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            className="flex-1 resize-none max-h-32 min-h-[44px] rounded-2xl border border-brand-blue-100 bg-surface-soft px-3.5 py-2.5 text-[15px] text-brand-ink placeholder:text-brand-muted focus:outline-none focus:border-brand-blue-600 focus:bg-white field-sizing-content"
          />
          {busy ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="w-11 h-11 rounded-full bg-brand-blue-600 text-white flex items-center justify-center shrink-0" aria-label={t.stop}>
              <Square className="w-4 h-4" fill="currentColor" />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} className="w-11 h-11 rounded-full bg-brand-blue-600 text-white flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform" aria-label={t.send}>
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-[10px] text-center text-brand-muted mt-1.5">{config.disclaimer[lang]}</p>
      </form>
    </div>
  );
}
