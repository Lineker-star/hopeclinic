import type { Metadata } from 'next';
import BlogSections from '@/components/pages/BlogSections';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer, pageMetadata } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata('blog', (await params).locale);
}

export default async function BlogPage() {
  return <PageProvider page="blog" initial={await getPageServer('blog')}><BlogSections /></PageProvider>;
}
