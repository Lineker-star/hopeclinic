import type { Metadata } from 'next';
import MoreClient from './MoreClient';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer } from '@/lib/server-content';

export const metadata: Metadata = { title: 'More', robots: { index: false, follow: true } };

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export default async function MorePage() {
  return <PageProvider page="more" initial={await getPageServer('more')}><MoreClient /></PageProvider>;
}
