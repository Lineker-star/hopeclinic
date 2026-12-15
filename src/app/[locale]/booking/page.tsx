import type { Metadata } from 'next';
import BookingClient from './BookingClient';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('booking', (await params).locale);
}

export default async function BookingPage() {
  return <PageProvider page="booking" initial={await getPageServer('booking')}><BookingClient /></PageProvider>;
}
