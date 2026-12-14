import type { Metadata } from 'next';
import StaffSections from '@/components/pages/StaffSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('staff', (await params).locale);
}

export default async function StaffPage() {
  return <PageProvider page="staff" initial={await getPageServer('staff')}><StaffSections /></PageProvider>;
}
