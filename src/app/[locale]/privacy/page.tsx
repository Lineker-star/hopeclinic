import type { Metadata } from 'next';
import PrivacySections from '@/components/pages/PrivacySections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('privacy', (await params).locale);
}

export default async function PrivacyPage() {
  return <PageProvider page="privacy" initial={await getPageServer('privacy')}><PrivacySections /></PageProvider>;
}
