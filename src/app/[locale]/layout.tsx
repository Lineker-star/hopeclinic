import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Cormorant_Garamond, Nunito } from 'next/font/google';
import { routing } from '@/i18n/routing';
import TopBar from '@/components/layout/TopBar';
import Navbar from '@/components/layout/Navbar';
import NewsBar from '@/components/layout/NewsBar';
import Footer from '@/components/layout/Footer';
import EmergencyFloat from '@/components/ui/EmergencyFloat';
import CampaignPopup from '@/components/campaign/CampaignPopup';
import PublicityManager from '@/components/publicity/PublicityManager';
import ChatWidget from '@/components/chat/ChatWidget';
import LanguageBridge from '@/components/layout/LanguageBridge';
import ServiceWorker from '@/components/layout/ServiceWorker';
import ClinicJsonLd from '@/components/seo/ClinicJsonLd';
import { PageProvider, HiddenInEditor } from '@/components/home/HomeContent';
import { getPageServer } from '@/lib/server-content';
import AppShell, { InstallBanner, UpdateToast } from '@/components/app/AppShell';

// Runs before first paint so the installed app never flashes the website header.
const APP_MODE_SCRIPT = `try{var q=new URLSearchParams(location.search).get('app');var ss=sessionStorage;if(q==='1'){ss.setItem('hc_app_preview','1');ss.removeItem('hc_web_view')}if(q==='0'){ss.removeItem('hc_app_preview');ss.setItem('hc_web_view','1')}var src=new URLSearchParams(location.search).get('source');if(src==='app'||src==='twa'||document.referrer.indexOf('android-app://')===0)ss.setItem('hc_app_launch','1');var s=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true||ss.getItem('hc_app_launch')==='1';document.documentElement.dataset.app=((s&&ss.getItem('hc_web_view')!=='1')||ss.getItem('hc_app_preview')==='1')?'1':'0'}catch(e){}`;

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org'),
  title: {
    template: '%s | Hope Clinic Koumé — CMFI Healthcare',
    default: 'Hope Clinic Koumé — Healthcare for Everyone | CMFI Mercy Works',
  },
  description:
    'Hope Clinic Koumé — 68,791 patients treated over 10 years. Quality healthcare in Bertoua, Cameroon. Emergency 24/7: +237 650 441 422.',
  keywords: ['Hope Clinic', 'Koumé', 'Bertoua', 'Cameroon', 'Healthcare', 'CMFI', 'Mercy Works', 'ZTF Foundation', 'Campagne de santé'],
  openGraph: {
    type: 'website',
    siteName: 'Hope Clinic Koumé',
    images: [{ url: '/images/site/hero-surgery.webp', width: 1920, height: 1080, alt: 'Hope Clinic Koumé' }],
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  applicationName: 'Hope Clinic Koumé',
  appleWebApp: { capable: true, title: 'Hope Clinic', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!(routing.locales as readonly string[]).includes(locale)) notFound();

  const home = await getPageServer('home');

  return (
    <PageProvider page="home" initial={home}>
    <div
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className={`${cormorant.variable} ${nunito.variable} bg-surface-soft text-brand-ink antialiased`}
      style={{ fontFamily: 'var(--font-body), Nunito, sans-serif', minHeight: '100vh' }}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:text-brand-ink focus:px-4 focus:py-2 focus:rounded-lg focus:shadow">
        Skip to content
      </a>
      <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
      <div className="web-only">
        <div data-home="header">
        <TopBar />
        <Navbar />
        </div>
        <div className="fixed left-0 right-0 z-30" style={{ top: '100px' }}>
          <NewsBar />
        </div>
      </div>
      <AppShell />
      <main id="main" className="site-main pt-[136px]">
        {children}
      </main>
      <div className="web-only">
        <div data-home="footer"><Footer /></div>
        <HiddenInEditor><EmergencyFloat /></HiddenInEditor>
      </div>
      <HiddenInEditor>
        <InstallBanner />
        <UpdateToast />
        <CampaignPopup />
        <PublicityManager />
        <ChatWidget />
      </HiddenInEditor>
      <LanguageBridge locale={locale} />
      <ServiceWorker />
      <ClinicJsonLd />
    </div>
    </PageProvider>
  );
}
