import QRCode from 'qrcode';
import AppHome from '@/components/app/AppHome';
import HomeSections from '@/components/home/HomeSections';
import { BRAND } from '@/lib/brand';
import { resolveHome } from '@/lib/home-content';
import type { Metadata } from 'next';
import { getCampaignServer, getHomeServer } from '@/lib/server-content';
import { campaignStatus } from '@/lib/site-settings';

// Re-check the CMS every 5 minutes (campaign dates…); publishing the homepage refreshes it at once
export const revalidate = 300;

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

/** While a campaign is live, shared links to the homepage show its flyer and dates. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const c = await getCampaignServer();
  if (!campaignStatus(c).live) {
    const seo = resolveHome(await getHomeServer()).sections.seo;
    const own = (await params).locale === 'fr' ? seo.fr : undefined;
    const title = own?.title || String(seo.title); const description = own?.description || String(seo.description); const image = String(seo.image);
    return {
      title: { absolute: title }, description,
      ...(image ? { openGraph: { type: 'website' as const, title, description, images: [{ url: image }] }, twitter: { card: 'summary_large_image' as const, title, description, images: [image] } } : {}),
    };
  }
  const title = `${c.title} ${c.title_accent} — ${c.subtitle.split('·').pop()?.trim() ?? ''} | Hope Clinic Koumé`;
  const description = `${c.theme_translation || c.theme}. ${c.services.length} specialties, ${c.highlight} ${c.highlight_accent}, health check-ups at ${c.location}. Book online or call ${c.phones[0] ?? ''}.`;
  // Social networks preview JPEG more reliably than WebP
  const image = c.flyer_url.endsWith('campagne-sante-dec-2026.webp') ? '/images/campaign/campagne-sante-dec-2026.jpg' : c.flyer_url;
  return {
    title: { absolute: title },
    description,
    openGraph: { type: 'website', title, description, images: [{ url: image, alt: `${c.title} ${c.title_accent}` }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const qr = await QRCode.toString(`${SITE}${locale === 'fr' ? '/fr' : ''}/app?source=qr`, { type: 'svg', margin: 1, color: { dark: BRAND.ink, light: BRAND.white } });
  return (
    <>
      {/* Installed app: native-style home screen instead of the website homepage */}
      <div className="app-only" data-home="app_home"><AppHome /></div>
      <div className="web-only"><HomeSections qr={qr} /></div>
    </>
  );
}
