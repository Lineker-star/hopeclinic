import type { Metadata } from 'next';
import MyAppointmentsClient from './MyAppointmentsClient';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer } from '@/lib/server-content';

export const metadata: Metadata = {
  title: 'My appointments',
  description: 'Your Hope Clinic Koumé bookings saved on this device, with live status and notifications.',
  robots: { index: false, follow: true },
};

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export default async function MyAppointmentsPage() {
  return <PageProvider page="visits" initial={await getPageServer('visits')}><MyAppointmentsClient /></PageProvider>;
}
