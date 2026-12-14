import type { Metadata } from 'next';
import DoctorsSections from '@/components/pages/DoctorsSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('doctors', (await params).locale);
}

export default async function DoctorsPage() {
  return <PageProvider page="doctors" initial={await getPageServer('doctors')}><DoctorsSections /></PageProvider>;
}
