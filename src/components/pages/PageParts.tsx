'use client';
import { useMemo, type ComponentType, type ReactNode } from 'react';
import { applyWords } from '@/lib/page-words';
import Link from 'next/link';
import CustomBlock from '@/components/home/CustomBlock';
import { Buttons, Paragraphs, bgUrl, useHome, useSection, type Sec } from '@/components/home/HomeContent';

export const display = { fontFamily: 'Cormorant Garamond, serif' };
export const wrap = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';

/** The sections and added blocks of an edited page, in the order chosen in the admin. */
export function Sections({ view }: { view: Record<string, ComponentType> }) {
  const { content } = useHome();
  return <div className="bg-surface-soft">{content.layout.filter(l => l.on).map(({ id }) => {
    const View = view[id];
    return <div key={id} data-home={id}>{View ? <View /> : <CustomBlock id={id} />}</div>;
  })}</div>;
}

/** Title of the page over a photo. The installed app shows its own title bar instead. */
export function Banner({ id, className = 'py-20', children }: { id: string; className?: string; children?: ReactNode }) {
  const s = useSection(id);
  return (
    <div className={`page-hero relative bg-cover bg-brand-blue-600 ${className}`} style={{ backgroundImage: bgUrl(s.s('image')), backgroundPosition: s.s('focus') || 'center' }}>
      <div className="absolute inset-0 hero-overlay" />
      <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4">
        {s.has('kicker') && <span className="brand-kicker">{s.t('kicker')}</span>}
        {s.has('title') && <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3" style={display}>{s.t('title')}</h1>}
        {s.has('text') && <p className="text-brand-blue-50 text-lg">{s.t('text')}</p>}
        {s.has('crumb') && (
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand-yellow-300 transition-colors">Home</Link>
            <span>/</span>
            <span className="font-bold text-white">{s.t('crumb')}</span>
          </nav>
        )}
        {children}
      </div>
    </div>
  );
}

/** Closing invitation: title, text and buttons on a blue background. */
export function CallToAction({ id, className = '' }: { id: string; className?: string }) {
  const s = useSection(id);
  return (
    <section className={`py-14 bg-brand-blue-700 text-white text-center ${className}`}>
      <div className="max-w-2xl mx-auto px-4">
        {s.has('title') && <h2 className="text-3xl font-bold mb-3" style={display}>{s.t('title')}</h2>}
        <div className="space-y-3 mb-6"><Paragraphs sec={s} k="text" className="text-brand-blue-50 text-sm" /></div>
        <Buttons sec={s} on="dark" className="justify-center" size="px-6 py-3 rounded-xl" />
      </div>
    </section>
  );
}

/** A text where {count} is replaced by the real number. */
export function Counted({ sec, k, n }: { sec: Sec; k: string; n: number | string }) {
  const own = typeof sec.t(k) !== 'string'; // French typed in the admin: not to be translated again
  return <span {...(own ? { lang: 'fr', translate: 'no' as const, className: 'notranslate' } : {})}>{sec.s(k).replaceAll('{count}', String(n))}</span>;
}

/** A dictionary of words written in code, with the texts changed in the editor (see src/lib/page-words.ts). */
export function useWords<T>(id: string, base: T): T {
  const { content, fr } = useHome();
  const o = content.sections[id];
  return useMemo(() => (o ? applyWords(base, p => (fr ? o.fr?.[p] : typeof o[p] === 'string' ? (o[p] as string) : undefined)) : base), [o, fr, base]);
}
