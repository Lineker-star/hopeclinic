import type { Metadata } from 'next';
import ServicesSections from '@/components/pages/ServicesSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('services', (await params).locale);
}

export default async function ServicesPage() {
  return <PageProvider page="services" initial={await getPageServer('services')}><ServicesSections /></PageProvider>;
}
