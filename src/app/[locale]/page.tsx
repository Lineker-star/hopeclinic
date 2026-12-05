import HeroSection from '@/components/home/HeroSection';
import CampaignSpotlight from '@/components/campaign/CampaignSpotlight';
import StatsSection from '@/components/home/StatsSection';
import WelcomeSection from '@/components/home/WelcomeSection';
import DepartmentsGrid from '@/components/home/DepartmentsGrid';
import WorkingHours from '@/components/home/WorkingHours';
import FeaturedDoctors from '@/components/home/FeaturedDoctors';
import EmergencyBanner from '@/components/home/EmergencyBanner';
import BlogPreview from '@/components/home/BlogPreview';
import TestimonialsSection from '@/components/home/TestimonialsSection';
import MercyWorksSection from '@/components/home/MercyWorksSection';
import CTABooking from '@/components/home/CTABooking';
import PartnersSection from '@/components/home/PartnersSection';
import AppHome from '@/components/app/AppHome';
import AppPromoSection from '@/components/home/AppPromoSection';
import type { Metadata } from 'next';
import { getCampaignServer } from '@/lib/server-content';
import { campaignStatus } from '@/lib/site-settings';

// Re-check the CMS every 5 minutes (campaign on/off, dates, flyer)
export const revalidate = 300;

const DEFAULT_TITLE = 'Hope Clinic Koumé — Healthcare for Everyone | CMFI Mercy Works';
const DEFAULT_DESCRIPTION = 'Quality medical care in Bertoua, Cameroon. Emergency: +237 650 441 422. Hope Clinic Koumé — Healing Body, Mind & Spirit.';

/** While a campaign is live, shared links to the homepage show its flyer and dates. */
export async function generateMetadata(): Promise<Metadata> {
  const c = await getCampaignServer();
  if (!campaignStatus(c).live) return { title: { absolute: DEFAULT_TITLE }, description: DEFAULT_DESCRIPTION };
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
  return (
    <>
      {/* Installed app: native-style home screen instead of the website homepage */}
      <div className="app-only"><AppHome /></div>
      <div className="web-only">
      <HeroSection />
      <CampaignSpotlight />
      <StatsSection />
      <AppPromoSection locale={locale} />
      <WelcomeSection />
      <DepartmentsGrid />
      <WorkingHours />
      <FeaturedDoctors />
      <EmergencyBanner />
      <BlogPreview />
      <TestimonialsSection />
      <MercyWorksSection />
      <PartnersSection />
      <CTABooking />
      </div>
    </>
  );
}
