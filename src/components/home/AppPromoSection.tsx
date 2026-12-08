import Image from 'next/image';
import QRCode from 'qrcode';
import { CheckCircle2, Smartphone, Monitor, Apple } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { InstallHeroButton } from '@/components/app/InstallAppButton';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

/** Landing-page section inviting visitors to install the app (website only). */
export default async function AppPromoSection({ locale }: { locale: string }) {
  const lang = appLang(locale);
  const t = APP[lang];
  const qr = await QRCode.toString(`${SITE}${lang === 'fr' ? '/fr' : ''}/app?source=qr`, { type: 'svg', margin: 1, color: { dark: '#0F2340', light: '#FFFFFF' } });

  return (
    <section id="get-the-app" aria-labelledby="app-promo-title" translate={lang === 'fr' ? 'no' : undefined}
      className="relative overflow-hidden bg-gradient-to-br from-[#0F2340] via-[#16305A] to-[#1B3A6B] text-white">
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#C8102E]/20 blur-3xl" aria-hidden />
      <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[#D4A017]/10 blur-3xl" aria-hidden />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
        <div>
          <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3 py-1 text-xs font-semibold text-[#F5C842]">
            <Smartphone className="w-3.5 h-3.5" /> {t.promoKicker}
          </span>
          <h2 id="app-promo-title" className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {t.promoTitle}
          </h2>
          <p className="mt-4 text-white/80 text-base sm:text-lg max-w-xl">{t.promoText}</p>
          <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {t.promoPoints.map(p => (
              <li key={p} className="flex items-start gap-2 text-sm text-white/90">
                <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0" /> {p}
              </li>
            ))}
          </ul>
          <div className="mt-8"><InstallHeroButton /></div>
          <p className="mt-3 text-xs text-white/60">{t.autoUpdate}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
            <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5" /> Android</span>
            <span className="inline-flex items-center gap-1.5"><Apple className="w-3.5 h-3.5" /> iPhone · iPad</span>
            <span className="inline-flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> Windows · Mac · Chromebook</span>
          </p>
        </div>

        <div className="hidden sm:flex items-center justify-center gap-6">
          {/* Real screenshot of the app in a phone frame */}
          <div className="relative w-[230px] sm:w-[250px] aspect-[390/844] rounded-[40px] bg-[#0A1628] p-2.5 shadow-2xl ring-1 ring-white/10 rotate-[-3deg]">
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 bg-[#0A1628] rounded-b-2xl z-10" aria-hidden />
            <div className="relative w-full h-full rounded-[31px] overflow-hidden bg-[#F4F7FD]">
              <Image src="/images/app/screen-home.png" alt={t.promoTitle} fill sizes="250px" className="object-cover object-top" />
            </div>
          </div>
          <div className="hidden lg:flex flex-col items-center gap-2 text-center">
            <div className="w-36 h-36 rounded-2xl bg-white p-2 shadow-xl" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="text-xs text-white/70 max-w-[9rem]">{t.promoScan}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
