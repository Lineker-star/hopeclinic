'use client';
import Image from '@/components/ui/SafeImage';
import { CheckCircle2, Heart, Smartphone, Monitor, Apple } from 'lucide-react';
import { InstallHeroButton } from '@/components/app/InstallAppButton';
import { useHome, useSection } from './HomeContent';
// Imported (not linked by path) so the built-in pictures get their own URL and blur preview
import garden from '../../../public/images/site/app-garden-care.webp';
import appScreen from '../../../public/images/app/screen-home.png';
import gardenMobile from '../../../public/images/site/app-garden-care-mobile.webp';

const BUILT_IN: Record<string, typeof garden> = {
  '/images/site/app-garden-care.webp': garden, '/images/site/app-garden-care-mobile.webp': gardenMobile, '/images/app/screen-home.png': appScreen,
};
const picture = (src: string) => BUILT_IN[src] ?? src;

/** Invites visitors to install the app (website only). Content: Admin → Homepage → Get the app. `qr`: SVG made by the server. */
export default function AppPromoSection({ qr }: { qr: string }) {
  const sec = useSection('app');
  const { fr } = useHome();
  const wide = sec.s('image'); const phone = sec.s('image_mobile') || wide;
  const drawn = phone === '/images/site/app-garden-care-mobile.webp'; // the built-in drawing blends into the page at the bottom
  return (
    <section id="get-the-app" aria-labelledby="app-promo-title" className="relative isolate overflow-hidden bg-brand-blue-50 text-brand-ink">
      {/* The text sits on a white veil over the picture */}
      <div className="absolute inset-0 -z-10 garden-zoom" aria-hidden>
        {wide && <Image src={picture(wide)} alt="" fill placeholder={BUILT_IN[wide] ? 'blur' : 'empty'} loading="lazy" sizes="100vw" className={`hidden lg:block object-cover ${BUILT_IN[wide] ? 'object-[100%_100%]' : 'object-center'}`} />}
        {phone && (drawn
          ? <Image src={gardenMobile} alt="" fill placeholder="blur" loading="lazy" sizes="100vw" className="lg:hidden object-contain object-bottom" />
          : <span className="lg:hidden absolute inset-x-0 bottom-0 h-[70vw]"><Image src={picture(phone)} alt="" fill loading="lazy" sizes="100vw" className="object-cover" /></span>)}
      </div>
      <div className="absolute inset-0 -z-10 garden-veil" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-14 -z-10 garden-fade" aria-hidden />
      <div className={`relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 ${phone ? 'pb-[74vw]' : 'pb-14'} lg:pt-16 lg:pb-36 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center`}>
        <div>
          {sec.has('kicker') && (
            <span className="inline-flex items-center gap-2 bg-white border border-brand-blue-600 rounded-full px-3 py-1 text-xs font-bold text-brand-blue-700">
              <span className="w-2 h-2 rounded-full bg-brand-yellow-400 ring-2 ring-brand-yellow-400/40" aria-hidden /> {sec.t('kicker')}
            </span>
          )}
          <h2 id="app-promo-title" className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {sec.t('title')} <Heart className="inline-block w-6 h-6 -mt-3 text-brand-rose-500 fill-brand-rose-500" aria-hidden />
          </h2>
          <p className="mt-4 text-brand-ink text-base sm:text-lg max-w-xl whitespace-pre-line">{sec.t('text')}</p>
          <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {sec.list('points').filter(p => p.has('text')).map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-sm font-semibold text-brand-ink">
                <CheckCircle2 className="w-5 h-5 text-brand-blue-600 shrink-0" /> <span>{p.t('text')}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8" translate={fr ? 'no' : undefined}><InstallHeroButton /></div>
          {sec.has('note') && <p className="mt-3 text-xs text-brand-ink">{sec.t('note')}</p>}
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-ink">
            <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5" /> Android</span>
            <span className="inline-flex items-center gap-1.5"><Apple className="w-3.5 h-3.5" /> iPhone · iPad</span>
            <span className="inline-flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> Windows · Mac · Chromebook</span>
          </p>
        </div>

        <div className="hidden sm:flex items-center justify-center gap-6">
          {/* The app in a phone frame */}
          {sec.on('show_phone') && sec.has('screen') && (
            <div className="relative w-[230px] sm:w-[250px] aspect-[390/844] rounded-[40px] bg-brand-ink p-2.5 shadow-brand-lg ring-4 ring-white rotate-[-3deg]">
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 bg-brand-ink rounded-b-2xl z-10" aria-hidden />
              <div className="relative w-full h-full rounded-[31px] overflow-hidden bg-surface-soft">
                <Image src={picture(sec.s('screen'))} alt={sec.s('title')} fill sizes="250px" className="object-cover object-top" />
              </div>
            </div>
          )}
          {sec.on('show_qr') && (
            <div className="hidden lg:flex flex-col items-center gap-2 text-center self-start mt-4">
              <div className="rounded-2xl bg-white p-3 shadow-brand-lg ring-4 ring-white/70">
                <div className="w-32 h-32" dangerouslySetInnerHTML={{ __html: qr }} />
                {sec.has('scan') && <p className="mt-2 text-xs font-semibold text-brand-ink max-w-[8rem]">{sec.t('scan')}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
