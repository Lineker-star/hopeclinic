import type { Metadata } from 'next';
import ContactSections from '@/components/pages/ContactSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('contact', (await params).locale);
}

export default async function ContactPage() {
  return <PageProvider page="contact" initial={await getPageServer('contact')}><ContactSections /></PageProvider>;
}
