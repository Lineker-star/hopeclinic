import Image from 'next/image';
import QRCode from 'qrcode';
import { CheckCircle2, Heart, Smartphone, Monitor, Apple } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { InstallHeroButton } from '@/components/app/InstallAppButton';
import { BRAND } from '@/lib/brand';
// Imported (not linked by path) so each new picture gets its own URL and blur preview
import garden from '../../../public/images/site/app-garden-care.webp';
import appScreen from '../../../public/images/app/screen-home.png';
import gardenMobile from '../../../public/images/site/app-garden-care-mobile.webp';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

/** Landing-page section inviting visitors to install the app (website only). */
export default async function AppPromoSection({ locale }: { locale: string }) {
  const lang = appLang(locale);
  const t = APP[lang];
  const qr = await QRCode.toString(`${SITE}${lang === 'fr' ? '/fr' : ''}/app?source=qr`, { type: 'svg', margin: 1, color: { dark: BRAND.ink, light: BRAND.white } });

  return (
    <section id="get-the-app" aria-labelledby="app-promo-title" translate={lang === 'fr' ? 'no' : undefined}
      className="relative isolate overflow-hidden bg-brand-blue-50 text-brand-ink">
      {/* Garden: care, joy and compassion behind the text, which sits on a white veil */}
      <div className="absolute inset-0 -z-10 garden-zoom" aria-hidden>
        <Image src={garden} alt="" fill placeholder="blur" loading="lazy" sizes="100vw" className="hidden lg:block object-cover object-[100%_100%]" />
        <Image src={gardenMobile} alt="" fill placeholder="blur" loading="lazy" sizes="100vw" className="lg:hidden object-contain object-bottom" />
      </div>
      <div className="absolute inset-0 -z-10 garden-veil" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-14 -z-10 garden-fade" aria-hidden />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-[74vw] lg:pt-16 lg:pb-36 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
        <div>
          <span className="inline-flex items-center gap-2 bg-white border border-brand-blue-600 rounded-full px-3 py-1 text-xs font-bold text-brand-blue-700">
            <span className="w-2 h-2 rounded-full bg-brand-yellow-400 ring-2 ring-brand-yellow-400/40" aria-hidden /> {t.promoKicker}
          </span>
          <h2 id="app-promo-title" className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {t.promoTitle} <Heart className="inline-block w-6 h-6 -mt-3 text-brand-rose-500 fill-brand-rose-500" aria-hidden />
          </h2>
          <p className="mt-4 text-brand-ink text-base sm:text-lg max-w-xl">{t.promoText}</p>
          <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {t.promoPoints.map(p => (
              <li key={p} className="flex items-start gap-2 text-sm font-semibold text-brand-ink">
                <CheckCircle2 className="w-5 h-5 text-brand-blue-600 shrink-0" /> {p}
              </li>
            ))}
          </ul>
          <div className="mt-8"><InstallHeroButton /></div>
          <p className="mt-3 text-xs text-brand-ink">{t.autoUpdate}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-ink">
            <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5" /> Android</span>
            <span className="inline-flex items-center gap-1.5"><Apple className="w-3.5 h-3.5" /> iPhone · iPad</span>
            <span className="inline-flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> Windows · Mac · Chromebook</span>
          </p>
        </div>

        <div className="hidden sm:flex items-center justify-center gap-6">
          {/* Real screenshot of the app in a phone frame */}
          <div className="relative w-[230px] sm:w-[250px] aspect-[390/844] rounded-[40px] bg-brand-ink p-2.5 shadow-brand-lg ring-4 ring-white rotate-[-3deg]">
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 bg-brand-ink rounded-b-2xl z-10" aria-hidden />
            <div className="relative w-full h-full rounded-[31px] overflow-hidden bg-surface-soft">
              <Image src={appScreen} alt={t.promoTitle} fill sizes="250px" className="object-cover object-top" />
            </div>
          </div>
          <div className="hidden lg:flex flex-col items-center gap-2 text-center self-start mt-4">
            <div className="rounded-2xl bg-white p-3 shadow-brand-lg ring-4 ring-white/70">
              <div className="w-32 h-32" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="mt-2 text-xs font-semibold text-brand-ink max-w-[8rem]">{t.promoScan}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
