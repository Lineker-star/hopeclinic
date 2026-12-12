import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import Image from 'next/image';
import QRCode from 'qrcode';
import { CalendarCheck, BellRing, WifiOff, Phone, Languages, Zap, Smartphone, Apple, Monitor } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import InstallClient from './InstallClient';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = APP[appLang((await params).locale)];
  return { title: t.installTitle, description: t.installSub };
}

const FEATURE_ICONS = [Zap, CalendarCheck, BellRing, WifiOff, Phone, Languages];

export default async function AppDownloadPage({ params }: { params: Promise<{ locale: string }> }) {
  const lang = appLang((await params).locale);
  const t = APP[lang];
  const url = `${SITE}${lang === 'fr' ? '/fr' : ''}/app`;
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: BRAND.ink, light: BRAND.white } });

  return (
    <div translate={lang === 'fr' ? 'no' : undefined} className={lang === 'fr' ? 'notranslate' : undefined}>
      <section className="relative overflow-hidden brand-band text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand-rose-300/25 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-brand-yellow-400/20 blur-3xl mix-blend-screen" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 bg-brand-yellow-400 rounded-full px-3 py-1 text-xs font-bold text-brand-ink">
              <Smartphone className="w-3.5 h-3.5" /> Android · iPhone · Windows · Mac
            </span>
            <h1 className="mt-4 text-4xl sm:text-5xl font-bold leading-tight" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.installTitle}</h1>
            <p className="mt-4 text-brand-blue-50 text-base sm:text-lg max-w-xl mx-auto lg:mx-0">{t.installSub}</p>
            <div className="mt-7"><InstallClient lang={lang} /></div>
          </div>

          {/* Phone mock-up */}
          <div className="flex justify-center">
            <div className="relative w-[260px] h-[530px] rounded-[44px] bg-brand-ink p-3 shadow-2xl ring-4 ring-white">
              <div className="absolute top-3 left-1/2 -translate-x-1/2 w-24 h-6 bg-brand-ink rounded-b-2xl z-10" />
              <div className="w-full h-full rounded-[34px] bg-surface-soft overflow-hidden flex flex-col">
                <div className="bg-brand-blue-600 text-white pt-8 pb-4 px-4">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center"><Image src="/icons/icon-192.png" alt="" width={22} height={22} /></span>
                    <span className="font-bold text-sm">Hope Clinic Koumé</span>
                  </div>
                  <p className="mt-3 text-[11px] text-brand-blue-50">{t.greeting(10)} 👋</p>
                  <p className="text-sm font-semibold">{t.welcome}</p>
                </div>
                <div className="p-3 grid grid-cols-3 gap-2">
                  {[t.quick.book, t.quick.visits, t.quick.emergency, t.quick.doctors, t.quick.services, t.quick.map].map((q, i) => (
                    <div key={q} className={`rounded-xl p-2 h-16 flex items-end text-[9px] font-bold leading-tight ${i === 0 ? 'bg-brand-red-500 text-white' : i === 2 ? 'bg-brand-rose-100 text-brand-red-600' : 'bg-white text-brand-ink shadow-sm'}`}>{q}</div>
                  ))}
                </div>
                <div className="mx-3 rounded-xl bg-white shadow-sm p-3">
                  <p className="text-[9px] font-bold text-brand-muted uppercase">{t.upcoming}</p>
                  <p className="text-xs font-bold text-brand-ink mt-1">Lun. 7 déc. · 09:30</p>
                  <span className="inline-block mt-1 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded-full px-2 py-0.5">{t.status.CONFIRMED}</span>
                </div>
                <div className="mt-auto bg-white border-t border-brand-blue-100 h-14 grid grid-cols-5 items-center text-[8px] font-semibold text-brand-muted text-center">
                  <span className="text-brand-ink">{t.nav.home}</span><span>{t.nav.doctors}</span>
                  <span className="mx-auto -mt-6 w-10 h-10 rounded-xl bg-brand-red-500 text-white flex items-center justify-center text-[8px]">{t.nav.book}</span>
                  <span>{t.nav.visits}</span><span>{t.nav.more}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {t.features.map(([title, text], i) => {
            const I = FEATURE_ICONS[i];
            return (
              <div key={title} className="bg-white rounded-2xl border border-brand-blue-100 p-5 shadow-sm">
                <span className="w-11 h-11 rounded-xl bg-brand-blue-50 text-brand-ink flex items-center justify-center"><I className="w-5 h-5" /></span>
                <h2 className="mt-3 font-bold text-brand-ink">{title}</h2>
                <p className="mt-1 text-sm text-brand-body">{text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border-y border-brand-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid lg:grid-cols-[1fr_auto] gap-10 items-start">
          <div className="grid md:grid-cols-3 gap-6">
            {([[Smartphone, t.installAndroid, t.installAndroidSteps], [Apple, t.installIos, t.installIosSteps], [Monitor, t.installDesktop, t.installDesktopSteps]] as const).map(([I, title, steps]) => (
              <div key={title}>
                <h3 className="font-bold text-brand-ink flex items-center gap-2"><I className="w-5 h-5 text-brand-blue-600" /> {title}</h3>
                <ol className="mt-3 space-y-2 text-sm text-brand-body list-decimal pl-5">
                  {steps.map(s => <li key={s}>{s}</li>)}
                </ol>
              </div>
            ))}
          </div>
          <div className="hidden lg:flex flex-col items-center gap-2 text-center">
            <div className="w-40 h-40 rounded-2xl border border-brand-blue-100 p-2 bg-white" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="text-xs text-brand-muted max-w-[10rem]">{t.scan}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
