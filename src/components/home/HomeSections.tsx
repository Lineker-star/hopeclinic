'use client';
import type { ComponentType } from 'react';
import HeroSection from './HeroSection';
import AppPromoSection from './AppPromoSection';
import StatsSection from './StatsSection';
import WelcomeSection from './WelcomeSection';
import DepartmentsGrid from './DepartmentsGrid';
import WorkingHours from './WorkingHours';
import FeaturedDoctors from './FeaturedDoctors';
import EmergencyBanner from './EmergencyBanner';
import BlogPreview from './BlogPreview';
import TestimonialsSection from './TestimonialsSection';
import MercyWorksSection from './MercyWorksSection';
import PartnersSection from './PartnersSection';
import CTABooking from './CTABooking';
import CustomBlock from './CustomBlock';
import CampaignSpotlight from '@/components/campaign/CampaignSpotlight';
import { useHome } from './HomeContent';

const VIEW: Record<string, ComponentType> = {
  hero: HeroSection, campaign: CampaignSpotlight, stats: StatsSection, welcome: WelcomeSection, departments: DepartmentsGrid, hours: WorkingHours, doctors: FeaturedDoctors,
  emergency: EmergencyBanner, blog: BlogPreview, testimonials: TestimonialsSection, mercy: MercyWorksSection, partners: PartnersSection, cta: CTABooking,
};

/** The website homepage: the sections and added blocks, in the order chosen in Admin → Homepage. */
export default function HomeSections({ qr }: { qr: string }) {
  const { content } = useHome();
  return <>{content.layout.filter(l => l.on).map(({ id }) => {
    const View = VIEW[id];
    return <div key={id} data-home={id} className="home-section">{id === 'app' ? <AppPromoSection qr={qr} /> : View ? <View /> : <CustomBlock id={id} />}</div>;
  })}</>;
}
