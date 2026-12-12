'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Bot, X } from 'lucide-react';
import { splitPath } from '@/components/app/AppShell';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import type { ChatLang, PublicChatConfig } from '@/lib/chatbot';

const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false });

/** Open the assistant from anywhere: window.dispatchEvent(new CustomEvent('hc:open-chat', { detail: { text } })) */
export const openChat = (text?: string) => window.dispatchEvent(new CustomEvent('hc:open-chat', { detail: { text } }));

const TEASE = {
  en: (name: string) => `Hi! I’m ${name}. Ask me about the clinic, your health or faith.`,
  fr: (name: string) => `Bonjour ! Je suis ${name}. Posez-moi vos questions sur la clinique, la santé ou la foi.`,
};

/**
 * Floating AI assistant for every visitor (website and installed app).
 * Settings come from Admin → AI Assistant via /api/chat/config.
 */
export default function ChatWidget() {
  const pathname = usePathname() ?? '/';
  const { path, locale } = splitPath(pathname);
  const lang: ChatLang = locale === 'fr' ? 'fr' : 'en';
  const info = useSiteInfo();
  const [config, setConfig] = useState<PublicChatConfig | null>(null);
  const [app, setApp] = useState(false);
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<string | null>(null);
  const [tease, setTease] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/chat/config').then(r => (r.ok ? r.json() : null)).then((c: PublicChatConfig | null) => { if (alive && c) setConfig(c); }).catch(() => {});
    const readMode = () => setApp(document.documentElement.dataset.app === '1');
    readMode();
    const mo = new MutationObserver(readMode);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-app'] });
    return () => { alive = false; mo.disconnect(); };
  }, []);

  // Opened from elsewhere (app home tile, a button on a page…)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      setInitial(text?.trim() ? text : null);
      setOpen(true); setTease(false);
    };
    window.addEventListener('hc:open-chat', onOpen);
    return () => window.removeEventListener('hc:open-chat', onOpen);
  }, []);

  // Greeting bubble once per visit after N seconds
  useEffect(() => {
    if (!config?.auto_open_seconds || open) return;
    if (sessionStorage.getItem('hc_chat_teased')) return;
    const id = window.setTimeout(() => { setTease(true); sessionStorage.setItem('hc_chat_teased', '1'); }, config.auto_open_seconds * 1000);
    return () => window.clearTimeout(id);
  }, [config, open]);

  // Lock the page behind the full-screen chat on phones
  useEffect(() => {
    if (!open || window.innerWidth >= 640) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!config?.enabled) return null;
  const onBooking = path === '/booking' || path.startsWith('/booking/');
  const allowed = (app ? config.show_on.app : config.show_on.website) && (!onBooking || config.show_on.booking_page);
  // The app home screen has its own "Ask AI" tile, so the floating button would only cover the emergency line
  const fab = allowed && !(app && path === '/');
  if (!allowed && !open) return null;

  const close = () => { setOpen(false); setInitial(null); };

  return (
    <>
      {!open && fab && (
        <div className="chat-fab fixed z-[45] right-6 bottom-24 flex flex-col items-end gap-2">
          {tease && (
            <div className="relative max-w-[240px] bg-white text-brand-ink text-[13px] leading-snug rounded-2xl rounded-br-md shadow-xl border border-brand-blue-100 pl-3.5 pr-8 py-2.5 chat-pop">
              <button type="button" onClick={() => { setOpen(true); setTease(false); }} className="text-left">{TEASE[lang](config.name)}</button>
              <button type="button" onClick={() => setTease(false)} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-brand-muted hover:bg-surface-soft" aria-label="✕"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          <button
            type="button"
            onClick={() => { setOpen(true); setTease(false); }}
            className="group flex items-center gap-2 h-14 pl-4 pr-5 rounded-full bg-gradient-to-r from-brand-blue-600 to-brand-blue-700 text-white shadow-xl hover:shadow-2xl hover:scale-[1.03] active:scale-95 transition-all"
            aria-label={lang === 'fr' ? `Discuter avec ${config.name}` : `Chat with ${config.name}`}
          >
            <span className="relative"><Bot className="w-6 h-6" /><span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-brand-blue-600" aria-hidden /></span>
            <span className="chat-fab-label text-sm font-bold hidden sm:inline" translate="no">{lang === 'fr' ? 'Une question ?' : 'Ask us'}</span>
          </button>
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-[95] sm:inset-auto sm:right-6 sm:bottom-6 sm:w-[400px] sm:h-[min(660px,calc(100vh-48px))] sm:rounded-3xl sm:shadow-2xl sm:border sm:border-brand-blue-100 overflow-hidden chat-pop"
          role="dialog" aria-modal="true" aria-label={config.name}>
          <ChatPanel
            config={config}
            lang={lang}
            channel={app ? 'app' : 'web'}
            page={pathname}
            emergencyPhone={info.emergency_phone}
            whatsapp={info.whatsapp}
            onClose={close}
            onNavigate={() => { if (window.innerWidth < 640) close(); }}
            initialText={initial}
            className="h-full"
          />
        </div>
      )}
    </>
  );
}
