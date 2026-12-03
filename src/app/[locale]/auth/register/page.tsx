import { redirect } from 'next/navigation';

/**
 * Patient accounts are not used: booking needs no account and patients track
 * their appointment with the booking reference. Old links land on the tracker.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(locale === 'en' ? '/dashboard' : `/${locale}/dashboard`);
}
