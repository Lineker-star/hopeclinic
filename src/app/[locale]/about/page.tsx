import type { Metadata } from 'next';
import AboutSections from '@/components/about/AboutSections';
import { PageProvider } from '@/components/home/HomeContent';
import { resolveAbout } from '@/lib/about-content';
import { getPageServer, seoMetadata } from '@/lib/server-content';

// Publishing in Admin → About Page refreshes it at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return seoMetadata(resolveAbout(await getPageServer('about')).sections.about_seo, (await params).locale);
}

export default async function AboutPage() {
  return <PageProvider page="about" initial={await getPageServer('about')}><AboutSections /></PageProvider>;
}
