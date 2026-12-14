import type { Metadata } from 'next';
import GallerySections from '@/components/pages/GallerySections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('gallery', (await params).locale);
}

export default async function GalleryPage() {
  return <PageProvider page="gallery" initial={await getPageServer('gallery')}><GallerySections /></PageProvider>;
}
