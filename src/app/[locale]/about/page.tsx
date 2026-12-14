import type { Metadata } from 'next';
import AboutSections from '@/components/pages/AboutSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('about', (await params).locale);
}

export default async function AboutPage() {
  return <PageProvider page="about" initial={await getPageServer('about')}><AboutSections /></PageProvider>;
}
