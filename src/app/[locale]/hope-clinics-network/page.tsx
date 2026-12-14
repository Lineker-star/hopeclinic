import type { Metadata } from 'next';
import NetworkSections from '@/components/pages/NetworkSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('network', (await params).locale);
}

export default async function NetworkPage() {
  return <PageProvider page="network" initial={await getPageServer('network')}><NetworkSections /></PageProvider>;
}
