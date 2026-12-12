'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import PublicityView, { type PubLang } from '@/components/publicity/PublicityView';
import { normalizePublicity, type Publicity } from '@/lib/publicity';

/**
 * Live preview shown in an iframe by the publicity editor (Admin → Publicities).
 * Receives the publicity being edited through postMessage, so phone and desktop
 * previews use real screen sizes.
 */
export default function PublicityPreviewPage() {
  const [ad, setAd] = useState<Publicity | null>(null);
  const [lang, setLang] = useState<PubLang>('fr');
  const [run, setRun] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'pub-preview') return;
      setAd(normalizePublicity(e.data.ad));
      setLang(e.data.lang === 'en' ? 'en' : 'fr');
      if (e.data.replay) { setHidden(false); setRun(r => r + 1); }
    };
    window.addEventListener('message', onMsg);
    window.parent?.postMessage({ type: 'pub-preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-surface-soft" style={{ fontFamily: 'Nunito, system-ui, sans-serif' }}>
      {/* A stand-in page behind the pop-up */}
      <div className="absolute inset-0 p-4 space-y-3" aria-hidden>
        <div className="h-12 rounded-xl bg-brand-blue-600" />
        <div className="h-40 rounded-2xl bg-gradient-to-br from-brand-blue-700 to-brand-blue-600" />
        <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map(i => <div key={i} className="h-24 rounded-xl bg-white border border-brand-blue-100" />)}</div>
        <div className="h-4 w-2/3 rounded bg-brand-blue-100" /><div className="h-4 w-1/2 rounded bg-brand-blue-100" />
      </div>
      <AnimatePresence>
        {ad && !hidden && <PublicityView key={`${ad.design.layout}-${ad.design.effect}-${run}`} ad={ad} lang={lang} preview onClose={() => setHidden(true)} />}
      </AnimatePresence>
      {hidden && (
        <button type="button" onClick={() => { setHidden(false); setRun(r => r + 1); }}
          className="absolute inset-x-0 bottom-6 mx-auto w-fit rounded-full bg-brand-blue-600 text-white text-sm font-bold px-4 py-2 shadow-lg">
          Show again
        </button>
      )}
    </div>
  );
}
