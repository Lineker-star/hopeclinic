'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot, KeyRound, Database, BookOpen, MessagesSquare, FlaskConical, Settings2, CheckCircle, AlertTriangle, Loader2,
  RefreshCw, Trash2, Plus, ChevronUp, ChevronDown, ThumbsUp, ThumbsDown, Flag, Search, ChevronLeft, ChevronRight, Eye, X, Sparkles,
} from 'lucide-react';
import { Card, Field, Toggle, inputCls, useSetting, SaveButton, StatusMessage, StringList } from '@/components/admin/ui';
import { useAdmin } from '@/components/admin/AdminContext';
import ChatPanel from '@/components/chat/ChatPanel';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { CHAT_MODELS, DEFAULT_CHATBOT, normalizeChatbot, toPublicChat, type ChatbotConfig, type ChatLang, type FaqEntry, type ChatProvider, PROVIDERS } from '@/lib/chatbot';

type KeyState = { configured: boolean; source: 'env' | 'admin' | null; hint: string | null };
const ENGINE: Record<ChatProvider, { name: string; env: string; placeholder: string; where: string; url: string }> = {
  claude: { name: 'Claude (Anthropic)', env: 'ANTHROPIC_API_KEY', placeholder: 'sk-ant-…', where: 'console.anthropic.com → API keys (paid, prepaid credit)', url: 'https://console.anthropic.com/settings/keys' },
  gemini: { name: 'Gemini (Google)', env: 'GEMINI_API_KEY', placeholder: 'AIza… or AQ.…', where: 'aistudio.google.com → Get API key (has a free tier with daily limits)', url: 'https://aistudio.google.com/apikey' },
  openrouter: { name: 'OpenRouter', env: 'OPENROUTER_API_KEY', placeholder: 'sk-or-…', where: 'openrouter.ai → Keys (free models available, limited per day)', url: 'https://openrouter.ai/settings/keys' },
  custom: { name: 'Other AI service', env: 'CUSTOM_AI_API_KEY', placeholder: 'API key', where: 'the service’s dashboard (any OpenAI-compatible API: CoArena, Requesty, Groq…). Set its address in Settings', url: 'https://www.requesty.ai/' },
};
const engineName = (p: ChatProvider, cfg?: ChatbotConfig) => (p === 'custom' && cfg ? cfg.custom.label : ENGINE[p].name);
const anyKey = (s: Status | null) => Boolean(s && PROVIDERS.some(p => s.keys[p]?.configured));
type EngineEvent = { kind: string; status?: number; message: string; at: string; count?: number };

interface Status {
  key: KeyState;
  keys: Record<ChatProvider, KeyState>;
  cooling: { provider: ChatProvider; cooling: boolean; kind: string | null; minutes: number }[];
  primary: ChatProvider; fallback: boolean; gemini_model: string;
  geminiModels: { id: string; label: string }[] | null;
  engineLog: Partial<Record<ChatProvider, EngineEvent>>;
  order: ChatProvider[];
  models: { id: string; label: string }[] | null;
  modelsError: string | null;
  tables: boolean; model: string; enabled: boolean;
  knowledge: { stats: Record<string, number>; chars: number; text?: string };
}
interface ConvRow {
  id: string; lang: string; page: string; channel: string; message_count: number; rating: number | null;
  urgent: boolean; flagged: boolean; title: string | null; provider?: string | null; input_tokens: number; output_tokens: number; created_at: string; updated_at: string;
}
interface ConvStats {
  conversations: number; messages: number; liked: number; disliked: number; urgent: number; french: number;
  providers?: Record<ChatProvider | 'offline', number>;
  input_tokens: number; output_tokens: number; daily: { day: string; n: number }[];
}

type Tab = 'overview' | 'settings' | 'knowledge' | 'conversations' | 'test';
const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings2 },
  { id: 'knowledge', label: 'Knowledge & FAQ', icon: BookOpen },
  { id: 'conversations', label: 'Conversations', icon: MessagesSquare },
  { id: 'test', label: 'Test chat', icon: FlaskConical },
];

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const STAT_LABEL: Record<string, string> = {
  departments: 'Departments', doctors: 'Doctors', articles: 'Health articles', announcements: 'Active adverts', staff: 'Staff', characters: 'Characters',
};

/** Admin → AI Assistant: configure, feed, supervise and test the visitor chatbot. */
export default function AssistantPage() {
  const me = useAdmin();
  const isSuper = me?.role === 'super_admin';
  const info = useSiteInfo();
  const setting = useSetting<ChatbotConfig>('chatbot', DEFAULT_CHATBOT);
  const cfg = useMemo(() => normalizeChatbot(setting.value), [setting.value]);
  const set = (patch: Partial<ChatbotConfig>) => setting.setValue({ ...cfg, ...patch });
  const [tab, setTab] = useState<Tab>('overview');
  const [status, setStatus] = useState<Status | null>(null);

  const loadStatus = useCallback(async (preview = false) => {
    const r = await fetch(`/api/admin/chatbot/status${preview ? '?preview=1' : ''}`, { cache: 'no-store' });
    if (r.ok) setStatus(await r.json());
  }, []);
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-blue-600 to-brand-blue-700 text-white flex items-center justify-center"><Bot className="w-6 h-6" /></span>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-brand-ink">AI Assistant</h1>
          <p className="text-sm text-brand-muted">The chat bubble every visitor sees. It answers from everything on the website, explains health topics, prepares consultations and guides people around the site.</p>
        </div>
        <Toggle checked={cfg.enabled} onChange={v => { const next = { ...cfg, enabled: v }; setting.setValue(next); void setting.save(next); }} label={cfg.enabled ? 'On for visitors' : 'Off'} />
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-brand-blue-100">
        {TABS.map(t => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-brand-blue-600 text-brand-ink' : 'border-transparent text-brand-muted hover:text-brand-ink'}`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {setting.loading ? <p className="flex items-center gap-2 text-sm text-brand-muted"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p> : (
        <>
          {tab === 'overview' && <Overview status={status} isSuper={isSuper} reload={loadStatus} cfg={cfg} goTo={setTab} />}
          {tab === 'settings' && <SettingsTab cfg={cfg} set={set} setting={setting} status={status} />}
          {tab === 'knowledge' && <KnowledgeTab cfg={cfg} set={set} setting={setting} status={status} reload={loadStatus} />}
          {tab === 'conversations' && <ConversationsTab />}
          {tab === 'test' && <TestTab cfg={cfg} ai={anyKey(status)} phone={info.emergency_phone} />}
        </>
      )}
    </div>
  );
}

/* ───────────── Overview ───────────── */
function Overview({ status, isSuper, reload, cfg, goTo }: { status: Status | null; isSuper: boolean; reload: (p?: boolean) => Promise<void>; cfg: ChatbotConfig; goTo: (t: Tab) => void }) {
  const [stats, setStats] = useState<ConvStats | null>(null);

  useEffect(() => {
    fetch('/api/admin/chatbot/conversations?page=0', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => setStats(d?.stats ?? null)).catch(() => {});
  }, []);

  const max = Math.max(1, ...(stats?.daily.map(d => d.n) ?? [1]));
  const model = CHAT_MODELS.find(m => m.id === cfg.model);
  const engineLabel = (p: ChatProvider) => (p === 'claude' ? model?.label ?? cfg.model : p === 'gemini' ? `Gemini · ${cfg.gemini_model}` : p === 'openrouter' ? `OpenRouter · ${cfg.openrouter_model}` : `${cfg.custom.label} · ${cfg.custom.model || '?'}`);
  const brain = !status ? 'Checking…' : !anyKey(status) ? 'No AI key yet — the assistant answers from your FAQ and the clinic details only.'
    : (() => {
      const ready = cfg.order.filter(p => status.keys[p]?.configured);
      const [first, ...rest] = cfg.fallback ? ready : ready.slice(0, 1);
      return `${engineLabel(first)} answers${rest.length ? `; then ${rest.map(engineLabel).join(', then ')} if it fails` : ''}.`;
    })();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatusTile ok={anyKey(status)} icon={KeyRound} title="AI brain" text={brain} />
        <StatusTile ok={Boolean(status?.tables)} icon={Database} title="Conversation history"
          text={!status ? 'Checking…' : status.tables ? (cfg.save_conversations ? `Saved for ${cfg.retention_days} days` : 'Saving is turned off') : 'Database tables missing — run the chatbot migration in Supabase. The chat still works, but nothing is saved.'} />
        <StatusTile ok={Boolean(status && status.knowledge.chars > 0)} icon={BookOpen} title="Knowledge"
          text={status ? `${Math.round(status.knowledge.chars / 1000)}k characters from the website · ${cfg.faq.length} FAQ` : 'Checking…'} />
      </div>

      {stats && (
        <Card title="Last 30 days" description="Visitor conversations (your own tests are not counted).">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              ['Conversations', stats.conversations], ['Messages', stats.messages], ['Helpful 👍', stats.liked],
              ['Not helpful 👎', stats.disliked], ['Possible emergencies', stats.urgent], ['In French', stats.french],
              ...(stats.providers ? [...PROVIDERS.filter(p => stats.providers![p]).map(p => [`Answered by ${engineName(p, cfg)}`, stats.providers![p]]), ['Without AI (FAQ)', stats.providers.offline]] : []),
            ].map(([l, v]) => (
              <div key={l as string} className="rounded-lg bg-surface-soft p-3">
                <p className="text-2xl font-bold text-brand-ink">{v as number}</p>
                <p className="text-[11px] text-brand-muted">{l as string}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-brand-ink mb-2">Conversations per day (14 days)</p>
            <div className="flex items-end gap-1 h-24" role="img" aria-label="Conversations per day">
              {stats.daily.map(d => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1 group" title={`${d.day}: ${d.n}`}>
                  <div className="w-full rounded-t bg-brand-blue-700 group-hover:bg-brand-blue-600 transition-colors" style={{ height: `${Math.max(2, (d.n / max) * 80)}px` }} />
                  <span className="text-[9px] text-brand-muted">{d.day.slice(8)}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-brand-muted">AI usage: {(stats.input_tokens / 1000).toFixed(0)}k tokens read · {(stats.output_tokens / 1000).toFixed(0)}k tokens written. Most of what is read is the website knowledge, which is cached and billed at a reduced rate.</p>
        </Card>
      )}

      <Card title="AI engines" description="Add as many as you like. They are tried in order: if one fails, runs out of credit or hits its daily limit, the next one answers automatically. With no key at all, the assistant still answers from your FAQ and the clinic details.">
        <div className="grid gap-4 lg:grid-cols-2">
          {cfg.order.map((p, i) => (
            <KeyBox key={p} p={p} name={engineName(p, cfg)} status={status} isSuper={isSuper} reload={reload} rank={i + 1} />
          ))}
        </div>
        <button type="button" onClick={() => goTo('settings')} className="text-sm font-semibold text-brand-blue-700 hover:underline">Change the order, models and the other service’s address in Settings →</button>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {([
          ['settings', 'Adjust name, greeting, model and where it appears', Settings2],
          ['knowledge', 'Add FAQ answers and special instructions', BookOpen],
          ['test', 'Try the assistant before visitors do', FlaskConical],
        ] as const).map(([t, l, I]) => (
          <button key={t} type="button" onClick={() => goTo(t)} className="flex items-center gap-3 text-left bg-white border border-brand-blue-100 rounded-xl p-4 hover:border-brand-blue-600 transition-colors">
            <I className="w-5 h-5 text-brand-blue-700 shrink-0" /><span className="text-sm font-semibold text-brand-ink">{l}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function KeyBox({ p, name, status, isSuper, reload, rank }: { p: ChatProvider; name: string; status: Status | null; isSuper: boolean; reload: (p?: boolean) => Promise<void>; rank: number }) {
  const E = ENGINE[p];
  const last = status?.engineLog?.[p];
  const [test, setTest] = useState<{ ok: boolean; model?: string; seconds?: number; firstSeconds?: number; text?: string; error?: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const runTest = async () => {
    setTesting(true); setTest(null);
    try {
      const r = await fetch('/api/admin/chatbot/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: p }) });
      setTest(await r.json());
    } catch { setTest({ ok: false, error: 'Network error' }); } finally { setTesting(false); }
  };
  const st = status?.keys[p];
  const cool = status?.cooling.find(c => c.provider === p);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/admin/chatbot/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: p, api_key: key }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setMsg({ ok: true, msg: `Key saved (${d.hint}).` }); setKey(''); await reload(); }
      else setMsg({ ok: false, msg: d.error ?? 'Could not save the key' });
    } catch { setMsg({ ok: false, msg: 'Network error' }); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Remove the saved ${name} key?`)) return;
    setBusy(true);
    await fetch(`/api/admin/chatbot/key?provider=${p}`, { method: 'DELETE' }).catch(() => {});
    setBusy(false); setMsg({ ok: true, msg: 'Key removed.' }); await reload();
  };
  return (
    <div className={`rounded-xl border p-4 space-y-3 ${st?.configured ? 'border-green-200 bg-green-50/40' : 'border-brand-blue-100'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-bold text-brand-ink flex-1">{name}</p>
        <span className={`text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 ${rank === 1 ? 'bg-brand-blue-600 text-white' : 'bg-brand-blue-50 text-brand-ink'}`}>{rank === 1 ? 'Main' : `#${rank}`}</span>
        {st?.configured
          ? <span className="text-[11px] font-semibold text-green-700 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> {st.source === 'env' ? 'Key on hosting' : `Key ${st.hint}`}</span>
          : <span className="text-[11px] font-semibold text-brand-muted">No key</span>}
      </div>
      {cool?.cooling && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {cool.kind === 'quota' ? 'Out of credit or daily limit reached' : cool.kind === 'auth' ? 'Key rejected' : 'Not responding'} — paused for ~{cool.minutes} min, the other engine is answering.
        </p>
      )}
      {last && (
        <details className="text-xs text-brand-body bg-white/70 border border-brand-blue-100 rounded-lg px-2.5 py-1.5">
          <summary className="cursor-pointer">Last problem: <b>{last.kind === 'quota' ? 'out of credit / limit reached' : last.kind === 'auth' ? 'key rejected' : last.kind === 'busy' ? 'not responding' : 'error'}</b> · {fmt(last.at)}{last.count && last.count > 1 ? ` · ${last.count}× today` : ''}</summary>
          <p className="mt-1 break-words font-mono text-[11px]">{last.message}</p>
        </details>
      )}
      {st?.source === 'env' ? (
        <p className="text-xs text-brand-body">Set by <code className="px-1 bg-white rounded">{E.env}</code> on the hosting (Vercel). Change it there.</p>
      ) : isSuper ? (
        <>
          <Field label={st?.configured ? 'Replace the key' : 'Paste the API key'} hint={`Get one at ${E.where}. Stored privately and never shown again.`}>
            <input type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder={E.placeholder} className={inputCls} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !key.trim()} onClick={save} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Check and save
            </button>
            {st?.configured && <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center gap-2 border border-brand-red-500/30 text-brand-red-500 px-3 py-2 rounded-lg text-sm font-semibold"><Trash2 className="w-4 h-4" /> Remove</button>}
            <a href={E.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 text-sm font-semibold text-brand-blue-700 hover:underline">Get a key ↗</a>
          </div>
        </>
      ) : <p className="text-xs text-brand-muted">Only a super admin can set keys.</p>}
      {st?.configured && (
        <div className="space-y-2">
          <button type="button" onClick={runTest} disabled={testing} className="inline-flex items-center gap-2 border border-brand-blue-600/20 bg-white px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600 disabled:opacity-60">
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />} {testing ? 'Testing… (up to 30 s)' : 'Test this engine'}
          </button>
          {test && (
            <div className={`text-xs rounded-lg border px-3 py-2 ${test.ok ? 'border-green-200 bg-green-50 text-green-900' : 'border-red-200 bg-red-50 text-brand-red-600'}`}>
              <p className="font-bold">{test.ok ? `✓ Works — first words after ${test.firstSeconds?.toFixed(1)} s` : '✗ Not working'}{test.model ? ` · model ${test.model}` : ''}</p>
              <p className="mt-1 break-words">{test.ok ? test.text : test.error}</p>
              {test.ok && (test.firstSeconds ?? 0) > 10 && <p className="mt-1 font-semibold">Slow: visitors may give up. Consider a faster model.</p>}
            </div>
          )}
        </div>
      )}
      <StatusMessage status={msg} />
    </div>
  );
}

function StatusTile({ ok, icon: I, title, text }: { ok: boolean; icon: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <div className={`rounded-xl border p-4 ${ok ? 'border-green-200 bg-green-50/60' : 'border-amber-200 bg-amber-50/60'}`}>
      <div className="flex items-center gap-2 mb-1">
        <I className={`w-4 h-4 ${ok ? 'text-green-700' : 'text-amber-700'}`} />
        <p className="font-bold text-sm text-brand-ink flex-1">{title}</p>
        {ok ? <CheckCircle className="w-4 h-4 text-green-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
      </div>
      <p className="text-xs text-brand-body">{text}</p>
    </div>
  );
}

/* ───────────── Settings ───────────── */
function ModelPicker({ which, label, value, onChange, hint }: { which: 'gemini' | 'openrouter' | 'custom'; label: string; value: string; onChange: (v: string) => void; hint: string }) {
  const [models, setModels] = useState<{ id: string; label: string }[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setNote(null);
    const r = await fetch(`/api/admin/chatbot/status?models=${which}`, { cache: 'no-store' }).catch(() => null);
    const d = r?.ok ? await r.json() as Status : null;
    setLoading(false);
    if (which !== 'openrouter' && !d?.keys[which]?.configured) { setNote('Add this engine’s key on the Overview tab first (and save the address for the other service).'); return; }
    if (!d?.models?.length) { setNote(`Could not list the models${d?.modelsError ? ` (${d.modelsError})` : ''}. You can still type a model name.`); return; }
    setModels(d.models);
  };
  return (
    <Field label={label} hint={hint}>
      <div className="flex flex-wrap gap-2">
        {models ? (
          <select value={value} onChange={e => onChange(e.target.value)} className={`${inputCls} flex-1 min-w-[220px]`}>
            {!models.some(m => m.id === value) && <option value={value}>{value || '— choose —'}</option>}
            {models.map(m => <option key={m.id} value={m.id}>{m.label === m.id ? m.id : `${m.label} (${m.id})`}</option>)}
          </select>
        ) : (
          <input value={value} onChange={e => onChange(e.target.value.trim())} className={`${inputCls} flex-1 min-w-[220px]`} />
        )}
        <button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 border border-brand-blue-100 px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} List models
        </button>
      </div>
      {note && <span className="block text-[11px] text-amber-700 mt-1">{note}</span>}
    </Field>
  );
}

function BiLang({ cfg, set, k, label, rows = 3, max }: { cfg: ChatbotConfig; set: (p: Partial<ChatbotConfig>) => void; k: 'greeting' | 'disclaimer'; label: string; rows?: number; max?: number }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {(['en', 'fr'] as ChatLang[]).map(l => (
        <Field key={l} label={`${label} (${l === 'en' ? 'English' : 'Français'})`}>
          <textarea rows={rows} maxLength={max} value={cfg[k][l]} onChange={e => set({ [k]: { ...cfg[k], [l]: e.target.value } } as Partial<ChatbotConfig>)} className={inputCls} />
        </Field>
      ))}
    </div>
  );
}

type SettingHook = ReturnType<typeof useSetting<ChatbotConfig>>;

function SettingsTab({ cfg, set, setting, status }: { cfg: ChatbotConfig; set: (p: Partial<ChatbotConfig>) => void; setting: SettingHook; status: Status | null }) {
  return (
    <div className="space-y-6">
      <Card title="Identity" description="How the assistant introduces itself.">
        <Field label="Name"><input value={cfg.name} maxLength={40} onChange={e => set({ name: e.target.value })} className={inputCls} /></Field>
        <BiLang cfg={cfg} set={set} k="greeting" label="Welcome message" />
        <div className="grid gap-3 md:grid-cols-2">
          {(['en', 'fr'] as ChatLang[]).map(l => (
            <Field key={l} label={`Suggested questions (${l === 'en' ? 'English' : 'Français'})`} hint="Shown as buttons before the first message (up to 8).">
              <StringList items={cfg.suggestions[l]} onChange={v => set({ suggestions: { ...cfg.suggestions, [l]: v.slice(0, 8) } })} placeholder="Add a question…" />
            </Field>
          ))}
        </div>
        <BiLang cfg={cfg} set={set} k="disclaimer" label="Notice under the chat" rows={2} max={300} />
      </Card>

      <Card title="AI engines" description="The order engines are tried in. When one fails, runs out of credit or reaches its daily limit, the next one with a key answers. Keys are added on the Overview tab.">
        <ol className="space-y-2">
          {cfg.order.map((p, i) => {
            const has = status?.keys[p]?.configured;
            const move = (d: -1 | 1) => { const o = [...cfg.order]; [o[i], o[i + d]] = [o[i + d], o[i]]; set({ order: o, primary: o[0] }); };
            return (
              <li key={p} className="flex items-center gap-3 rounded-xl border border-brand-blue-100 bg-white px-3 py-2">
                <span className="w-7 h-7 rounded-full bg-brand-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-brand-ink">{engineName(p, cfg)}</span>
                  <span className={`block text-[11px] ${has ? 'text-green-700' : 'text-brand-muted'}`}>{has ? 'Key added' : 'No key — skipped'}</span>
                </span>
                <button type="button" disabled={i === 0} onClick={() => move(-1)} className="p-1.5 rounded-lg border border-brand-blue-100 disabled:opacity-30" aria-label="Move up"><ChevronUp className="w-4 h-4" /></button>
                <button type="button" disabled={i === cfg.order.length - 1} onClick={() => move(1)} className="p-1.5 rounded-lg border border-brand-blue-100 disabled:opacity-30" aria-label="Move down"><ChevronDown className="w-4 h-4" /></button>
              </li>
            );
          })}
        </ol>
        <Toggle checked={cfg.fallback} onChange={v => set({ fallback: v })} label="Switch to the next engine automatically when one fails or runs out (recommended)" />
        <ModelPicker which="gemini" label="Gemini model" value={cfg.gemini_model} onChange={v => set({ gemini_model: v })}
          hint="Recommended: gemini-3.5-flash-lite (fast, generous free tier). Some models never answer on free keys — if “Last problem” says “No answer within 20 seconds”, pick another model." />
        <ModelPicker which="openrouter" label="OpenRouter model" value={cfg.openrouter_model} onChange={v => set({ openrouter_model: v })}
          hint="“openrouter/free” picks a free model automatically. Models marked “free” cost nothing (limited requests per day)." />
        <div className="rounded-xl border border-brand-blue-100 p-3 space-y-3 bg-surface-soft">
          <p className="text-sm font-bold text-brand-ink">Other AI service (OpenAI-compatible)</p>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Name shown in the admin"><input value={cfg.custom.label} maxLength={40} onChange={e => set({ custom: { ...cfg.custom, label: e.target.value } })} className={inputCls} /></Field>
            <Field label="API address (base URL)" hint="From the service’s docs, usually ending in /v1 — e.g. https://router.requesty.ai/v1">
              <input value={cfg.custom.base_url} onChange={e => set({ custom: { ...cfg.custom, base_url: e.target.value.trim() } })} placeholder="https://…/v1" className={inputCls} />
            </Field>
          </div>
          <ModelPicker which="custom" label="Model" value={cfg.custom.model} onChange={v => set({ custom: { ...cfg.custom, model: v } })}
            hint="Click “List models” and pick one — the service’s name (e.g. “Coarena”) is not a model name. Free CoArena accounts can use gpt-6-luna (recommended), gemini-3-8-flash, ergo-1-0." />
        </div>
      </Card>

      <Card title="Claude model" description="Used when Claude answers. All three speak English and French.">
        <div className="grid gap-3 md:grid-cols-3">
          {CHAT_MODELS.map(m => (
            <button key={m.id} type="button" onClick={() => set({ model: m.id })}
              className={`text-left rounded-xl border-2 p-3 transition-colors ${cfg.model === m.id ? 'border-brand-blue-600 bg-surface-soft' : 'border-brand-blue-100 hover:border-brand-blue-500'}`}>
              <p className="font-bold text-sm text-brand-ink">{m.label}</p>
              <p className="text-xs text-brand-muted">{m.hint}</p>
            </button>
          ))}
        </div>
        <Field label="Thinking depth" hint="Low answers fastest and is right for most questions. Higher depth gives more careful answers but is slower and costs more.">
          <select value={cfg.effort} onChange={e => set({ effort: e.target.value as ChatbotConfig['effort'] })} className={inputCls}>
            <option value="low">Low — fast (recommended)</option>
            <option value="medium">Medium</option>
            <option value="high">High — most careful</option>
          </select>
        </Field>
      </Card>

      <Card title="What it helps with">
        <div className="space-y-3">
          <Toggle checked={cfg.features.preconsultation} onChange={v => set({ features: { ...cfg.features, preconsultation: v } })} label="Pre-consultation: asks about symptoms, suggests the right department and prepares the booking" />
          <Toggle checked={cfg.features.health_education} onChange={v => set({ features: { ...cfg.features, health_education: v } })} label="Health education: explains illnesses, prevention, nutrition, medicines in general terms" />
          <Toggle checked={cfg.features.site_guide} onChange={v => set({ features: { ...cfg.features, site_guide: v } })} label="Site guide: gives links to the right pages and explains how to use the site and app" />
          <Toggle checked={cfg.features.ministry} onChange={v => set({ features: { ...cfg.features, ministry: v } })} label="Ministry and faith: answers about CMFI, the ZTF Foundation, Mercy Works and the Christian faith with links to the sources, and offers prayer (see Ministry Knowledge)" />
        </div>
        <p className="text-[11px] text-brand-muted">Always on: clinic information, emergency guidance (it tells people to call immediately when symptoms sound serious), and it never gives a diagnosis or a prescription.</p>
      </Card>

      <Card title="Where it appears">
        <div className="space-y-3">
          <Toggle checked={cfg.show_on.website} onChange={v => set({ show_on: { ...cfg.show_on, website: v } })} label="Website" />
          <Toggle checked={cfg.show_on.app} onChange={v => set({ show_on: { ...cfg.show_on, app: v } })} label="Installed mobile app" />
          <Toggle checked={cfg.show_on.booking_page} onChange={v => set({ show_on: { ...cfg.show_on, booking_page: v } })} label="Also on the booking page (off keeps the form uncluttered)" />
        </div>
        <Field label="Greeting bubble after (seconds)" hint="Shows a small “Hi! Ask me…” bubble next to the chat button once per visit. 0 = never.">
          <input type="number" min={0} max={600} value={cfg.auto_open_seconds} onChange={e => set({ auto_open_seconds: Number(e.target.value) })} className={`${inputCls} max-w-[160px]`} />
        </Field>
      </Card>

      <Card title="Limits and privacy">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Messages per visitor per day" hint="Protects against abuse and runaway costs."><input type="number" min={5} max={1000} value={cfg.daily_limit} onChange={e => set({ daily_limit: Number(e.target.value) })} className={inputCls} /></Field>
          <Field label="Keep conversations for (days)" hint="Older conversations are deleted automatically every night."><input type="number" min={1} max={730} value={cfg.retention_days} onChange={e => set({ retention_days: Number(e.target.value) })} className={inputCls} /></Field>
        </div>
        <Toggle checked={cfg.save_conversations} onChange={v => set({ save_conversations: v })} label="Save conversations so staff can review them (visitors are told in the chat)" />
      </Card>

      <div className="flex flex-wrap items-center gap-3 sticky bottom-0 bg-surface-soft/90 backdrop-blur py-3">
        <SaveButton saving={setting.saving} onClick={() => setting.save(cfg)} />
        <button type="button" onClick={() => { if (window.confirm('Restore the default settings? FAQ and instructions are kept.')) set({ ...DEFAULT_CHATBOT, faq: cfg.faq, instructions: cfg.instructions, enabled: cfg.enabled }); }} className="text-sm text-brand-muted hover:text-brand-ink">Restore defaults</button>
        <StatusMessage status={setting.status} />
      </div>
    </div>
  );
}

/* ───────────── Knowledge & FAQ ───────────── */
function KnowledgeTab({ cfg, set, setting, status, reload }: { cfg: ChatbotConfig; set: (p: Partial<ChatbotConfig>) => void; setting: SettingHook; status: Status | null; reload: (p?: boolean) => Promise<void> }) {
  const [refreshing, setRefreshing] = useState(false);
  const [preview, setPreview] = useState(false);
  const [filter, setFilter] = useState('');
  const faq = cfg.faq;
  const setFaq = (f: FaqEntry[]) => set({ faq: f });
  const shown = faq.map((f, i) => ({ f, i })).filter(({ f }) => !filter || `${f.q} ${f.a} ${f.tags ?? ''}`.toLowerCase().includes(filter.toLowerCase()));

  const refresh = async () => {
    setRefreshing(true);
    await fetch('/api/admin/chatbot/status', { method: 'POST' }).catch(() => {});
    await reload(preview);
    setRefreshing(false);
  };

  return (
    <div className="space-y-6">
      <Card title="What the assistant knows" description="Read automatically from the website: clinic details and hours, about page, departments, services, doctors, staff, booking rules, payments, the campaign and adverts, network clinics, partners and all blog articles. Update those pages and the assistant follows (within 5 minutes, or press Refresh).">
        <div className="flex flex-wrap gap-2">
          {status && Object.entries(status.knowledge.stats).map(([k, v]) => (
            <span key={k} className="text-xs font-semibold bg-surface-soft text-brand-ink rounded-full px-3 py-1">{STAT_LABEL[k] ?? k}: {v}</span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={refresh} disabled={refreshing} className="inline-flex items-center gap-2 border border-brand-blue-100 px-4 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh now
          </button>
          <button type="button" onClick={async () => { const next = !preview; setPreview(next); if (next) await reload(true); }} className="inline-flex items-center gap-2 border border-brand-blue-100 px-4 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
            <Eye className="w-4 h-4" /> {preview ? 'Hide' : 'Show'} the full text
          </button>
        </div>
        {preview && status?.knowledge.text && (
          <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap text-[11px] leading-relaxed bg-brand-blue-600 text-brand-blue-50 rounded-lg p-4">{status.knowledge.text}</pre>
        )}
      </Card>

      <Card title="Special instructions" description="Anything extra the assistant should know or do — e.g. “Mention the free screening on Saturdays”, “Prices of consultations: …”, “Do not discuss …”.">
        <textarea rows={6} maxLength={6000} value={cfg.instructions} onChange={e => set({ instructions: e.target.value })} className={inputCls} placeholder="Write in English or French. One idea per line is easiest." />
        <p className="text-[11px] text-brand-muted">{cfg.instructions.length} / 6000</p>
      </Card>

      <Card title={`Frequently asked questions (${faq.length})`} description="Your exact answers. The assistant uses them first, and they are the only answers when no API key is set.">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFaq([{ q: '', a: '', lang: 'all', tags: '' }, ...faq])} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"><Plus className="w-4 h-4" /> Add a question</button>
          {faq.length > 4 && (
            <label className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search the FAQ…" className={`${inputCls} pl-9`} />
            </label>
          )}
        </div>
        {!faq.length && <p className="text-sm text-brand-muted">No FAQ yet. Add the questions patients ask most at the reception — opening hours on holidays, prices, what to bring, insurance…</p>}
        <div className="space-y-3">
          {shown.map(({ f, i }) => (
            <div key={i} className="rounded-xl border border-brand-blue-100 p-3 space-y-2 bg-surface-soft">
              <div className="flex gap-2">
                <input value={f.q} maxLength={300} onChange={e => setFaq(faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} placeholder="Question" className={`${inputCls} font-semibold`} />
                <select value={f.lang} onChange={e => setFaq(faq.map((x, j) => (j === i ? { ...x, lang: e.target.value as FaqEntry['lang'] } : x)))} className={`${inputCls} w-auto`} aria-label="Language">
                  <option value="all">EN + FR</option><option value="en">English</option><option value="fr">Français</option>
                </select>
                <button type="button" onClick={() => setFaq(faq.filter((_, j) => j !== i))} className="w-10 shrink-0 flex items-center justify-center rounded-lg text-brand-red-500 hover:bg-red-50" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
              </div>
              <textarea rows={3} maxLength={3000} value={f.a} onChange={e => setFaq(faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} placeholder="Answer (links like [Book](/booking) work)" className={inputCls} />
              <input value={f.tags ?? ''} maxLength={200} onChange={e => setFaq(faq.map((x, j) => (j === i ? { ...x, tags: e.target.value } : x)))} placeholder="Other words people use (optional): price, cost, tarif…" className={`${inputCls} text-xs`} />
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3 sticky bottom-0 bg-surface-soft/90 backdrop-blur py-3">
        <SaveButton saving={setting.saving} onClick={() => setting.save(normalizeChatbot(cfg))} />
        <StatusMessage status={setting.status} />
      </div>
    </div>
  );
}

/* ───────────── Conversations ───────────── */
function ConversationsTab() {
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ rows: ConvRow[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await fetch(`/api/admin/chatbot/conversations?filter=${filter}&page=${page}&q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setData(d); else { setData({ rows: [], total: 0 }); setError(d.error ?? 'Could not load conversations'); }
  }, [filter, page, query]);
  useEffect(() => { void load(); }, [load]);

  const flag = async (row: ConvRow) => {
    await fetch(`/api/admin/chatbot/conversations/${row.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flagged: !row.flagged }) });
    void load();
  };
  const remove = async (id: string) => {
    if (!window.confirm('Delete this conversation for good?')) return;
    await fetch(`/api/admin/chatbot/conversations/${id}`, { method: 'DELETE' });
    setOpenId(null); void load();
  };

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 30));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[['all', 'All'], ['urgent', '⚠️ Possible emergencies'], ['flagged', '🚩 Flagged'], ['disliked', '👎 Not helpful'], ['liked', '👍 Helpful'], ['test', '🧪 Admin tests']].map(([id, label]) => (
          <button key={id} type="button" onClick={() => { setFilter(id); setPage(0); }} className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${filter === id ? 'bg-brand-blue-600 text-white border-brand-blue-600' : 'bg-white text-brand-ink border-brand-blue-100'}`}>{label}</button>
        ))}
        <form onSubmit={e => { e.preventDefault(); setQuery(q); setPage(0); }} className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search words in messages…" className={`${inputCls} pl-9`} />
        </form>
      </div>
      {error && <p className="text-sm text-brand-red-500 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}. If the chatbot tables are missing, run the migration in Supabase.</p>}
      <div className="bg-white rounded-xl border border-brand-blue-100 divide-y divide-brand-blue-100">
        {!data && <p className="p-4 text-sm text-brand-muted flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p>}
        {data && !data.rows.length && <p className="p-6 text-sm text-center text-brand-muted">No conversations here yet.</p>}
        {data?.rows.map(r => (
          <button key={r.id} type="button" onClick={() => setOpenId(r.id)} className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-surface-soft">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-brand-ink truncate">{r.urgent && '⚠️ '}{r.flagged && '🚩 '}{r.title || '(no text)'}</p>
              <p className="text-[11px] text-brand-muted">{fmt(r.updated_at)} · {r.message_count} messages · {r.lang.toUpperCase()} · {r.channel === 'app' ? 'App' : r.channel === 'admin-test' ? 'Test' : 'Website'}{r.provider ? ` · ${r.provider === 'offline' ? 'FAQ' : ({ claude: 'Claude', gemini: 'Gemini', openrouter: 'OpenRouter', custom: 'Other AI' } as Record<string, string>)[r.provider] ?? r.provider}` : ''} · {r.page}</p>
            </div>
            {r.rating === 1 && <ThumbsUp className="w-4 h-4 text-green-600 shrink-0" />}
            {r.rating === -1 && <ThumbsDown className="w-4 h-4 text-brand-red-500 shrink-0" />}
            <ChevronRight className="w-4 h-4 text-brand-muted shrink-0" />
          </button>
        ))}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)} className="p-2 rounded-lg border border-brand-blue-100 disabled:opacity-40" aria-label="Previous"><ChevronLeft className="w-4 h-4" /></button>
          <span>{page + 1} / {pages}</span>
          <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)} className="p-2 rounded-lg border border-brand-blue-100 disabled:opacity-40" aria-label="Next"><ChevronRight className="w-4 h-4" /></button>
        </div>
      )}
      {openId && <Transcript id={openId} onClose={() => setOpenId(null)} onFlag={flag} onDelete={remove} rows={data?.rows ?? []} />}
    </div>
  );
}

function Transcript({ id, onClose, onFlag, onDelete, rows }: { id: string; onClose: () => void; onFlag: (r: ConvRow) => void; onDelete: (id: string) => void; rows: ConvRow[] }) {
  const [d, setD] = useState<{ conversation: ConvRow; messages: { id: number; role: string; content: string; created_at: string }[] } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/chatbot/conversations/${id}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(x => { if (alive) setD(x); }).catch(() => {});
    return () => { alive = false; };
  }, [id]);
  const row = rows.find(r => r.id === id) ?? d?.conversation;
  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-xl h-full bg-surface-soft flex flex-col shadow-2xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Conversation">
        <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-brand-blue-100">
          <p className="flex-1 font-bold text-brand-ink truncate">{row?.title ?? 'Conversation'}</p>
          {row && <button type="button" onClick={() => onFlag(row)} className={`p-2 rounded-lg ${row.flagged ? 'text-brand-red-500 bg-red-50' : 'text-brand-muted hover:bg-surface-soft'}`} title="Flag for follow-up"><Flag className="w-4 h-4" /></button>}
          <button type="button" onClick={() => onDelete(id)} className="p-2 rounded-lg text-brand-muted hover:text-brand-red-500 hover:bg-red-50" title="Delete"><Trash2 className="w-4 h-4" /></button>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-brand-muted hover:bg-surface-soft" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        {row && <p className="px-4 py-2 text-[11px] text-brand-muted bg-white border-b border-brand-blue-100">{fmt(row.created_at)} · {row.lang.toUpperCase()} · {row.channel} · started on {row.page} · {row.input_tokens + row.output_tokens} tokens</p>}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!d && <Loader2 className="w-5 h-5 animate-spin text-brand-muted" />}
          {d?.messages.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}>
              <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words ${m.role === 'user' ? 'bg-brand-blue-600 text-white rounded-tr-md' : 'bg-white border border-brand-blue-100 text-brand-ink rounded-tl-md'}`}>
                {m.content}
                <p className={`text-[10px] mt-1 ${m.role === 'user' ? 'text-brand-blue-50' : 'text-brand-muted'}`}>{fmt(m.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Test chat ───────────── */
function TestTab({ cfg, ai, phone }: { cfg: ChatbotConfig; ai: boolean; phone: string }) {
  const [lang, setLang] = useState<ChatLang>('en');
  const [n, setN] = useState(0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
      <Card title="Try it yourself" description="This chat uses the saved settings (save first after changes). Test conversations are kept apart from visitor ones and do not count toward limits.">
        <div className="flex gap-2">
          {(['en', 'fr'] as ChatLang[]).map(l => (
            <button key={l} type="button" onClick={() => { setLang(l); setN(x => x + 1); }} className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${lang === l ? 'bg-brand-blue-600 text-white border-brand-blue-600' : 'bg-white border-brand-blue-100 text-brand-ink'}`}>{l === 'en' ? 'English' : 'Français'}</button>
          ))}
        </div>
        <ul className="text-sm text-brand-body space-y-1.5 list-disc pl-5">
          <li>Ask about opening hours, a doctor, a service, the campaign.</li>
          <li>Describe symptoms (“my child has had a fever for 3 days”) to see the pre-consultation and the booking link.</li>
          <li>Try an emergency (“chest pain and difficulty breathing”) — it must tell you to call immediately.</li>
          <li>Ask something off-topic — it should politely steer back to health.</li>
        </ul>
        {!ai && <p className="flex items-center gap-2 text-sm text-amber-700"><Sparkles className="w-4 h-4" /> No API key yet: you will see FAQ-only answers.</p>}
      </Card>
      <div className="h-[640px] rounded-3xl overflow-hidden border border-brand-blue-100 shadow-xl">
        <ChatPanel key={`${lang}-${n}`} config={toPublicChat(cfg, ai)} lang={lang} channel="admin-test" page="/admin-test" emergencyPhone={phone} whatsapp={phone} className="h-full" />
      </div>
    </div>
  );
}
