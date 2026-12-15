import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { appLang } from '@/lib/app-i18n';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';
import AppSections from './AppSections';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('app', (await params).locale);
}

export default async function AppDownloadPage({ params }: { params: Promise<{ locale: string }> }) {
  const lang = appLang((await params).locale);
  const url = `${SITE}${lang === 'fr' ? '/fr' : ''}/app`;
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: BRAND.ink, light: BRAND.white } });
  return <PageProvider page="app" initial={await getPageServer('app')}><AppSections qr={qr} /></PageProvider>;
}
