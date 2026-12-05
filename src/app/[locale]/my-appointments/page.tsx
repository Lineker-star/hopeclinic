import type { Metadata } from 'next';
import MyAppointmentsClient from './MyAppointmentsClient';
import { appLang } from '@/lib/app-i18n';

export const metadata: Metadata = {
  title: 'My appointments',
  description: 'Your Hope Clinic Koumé bookings saved on this device, with live status and notifications.',
  robots: { index: false, follow: true },
};

export default async function MyAppointmentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <MyAppointmentsClient lang={appLang(locale)} />;
}
