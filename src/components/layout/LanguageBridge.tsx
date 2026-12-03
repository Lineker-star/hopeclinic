'use client';
import { useEffect } from 'react';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate?: { TranslateElement?: new (opts: Record<string, unknown>, id: string) => unknown } };
    __hcDomPatched?: boolean;
  }
}

/** Google Translate language codes for our locales. */
const GT_CODES: Record<string, string> = {
  en: 'en', fr: 'fr', es: 'es', de: 'de', pt: 'pt', ar: 'ar', zh: 'zh-CN', hi: 'hi', ru: 'ru', ko: 'ko',
};

function setCookie(value: string | null) {
  const host = window.location.hostname;
  const domains = ['', host, host.split('.').slice(-2).join('.')].filter((d, i, a) => a.indexOf(d) === i);
  for (const d of domains) {
    const domainPart = d ? `; domain=${d.startsWith('.') ? d : `.${d}`}` : '';
    document.cookie = value
      ? `googtrans=${value}; path=/${domainPart}`
      : `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${domainPart}`;
  }
}

/**
 * React + in-page translators: the translator replaces text nodes, then React
 * tries to remove nodes that are no longer children and throws. Make those
 * DOM calls tolerant (widely used mitigation).
 */
function patchDom() {
  if (window.__hcDomPatched) return;
  window.__hcDomPatched = true;
  const origRemove = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return origRemove.call(this, child) as T;
  };
  const origInsert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return origInsert.call(this, node, null) as T;
    return origInsert.call(this, node, ref) as T;
  };
}

/**
 * Makes the language switcher real: content is authored in English and the
 * selected locale (from the URL, e.g. /fr/...) is applied with Google's
 * website translator.
 */
export default function LanguageBridge({ locale }: { locale: string }) {
  useEffect(() => {
    const target = GT_CODES[locale] ?? 'en';
    if (target === 'en') {
      const had = document.cookie.includes('googtrans=');
      setCookie(null);
      // A previously translated page needs a reload to restore the original text
      if (had && document.documentElement.classList.contains('translated-ltr')) window.location.reload();
      return;
    }
    patchDom();
    setCookie(`/en/${target}`);
    if (document.getElementById('google-translate-script')) return;

    const holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.style.display = 'none';
    document.body.appendChild(holder);

    window.googleTranslateElementInit = () => {
      const TE = window.google?.translate?.TranslateElement;
      if (TE) new TE({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
    };
    const s = document.createElement('script');
    s.id = 'google-translate-script';
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.body.appendChild(s);
  }, [locale]);

  return null;
}
