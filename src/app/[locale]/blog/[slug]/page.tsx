import type { Metadata } from 'next';
import BlogPostClient from './BlogPostClient';
import { getPostMeta, clip } from '@/lib/server-content';

type Props = { params: Promise<{ slug: string; locale: string }> };

/** Server metadata so shared links (WhatsApp, Facebook, X) show the article title, summary and cover. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostMeta(slug);
  if (!post) return { title: 'Article not found' };
  const images = post.cover ? [{ url: post.cover, width: 1200, height: 630, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: clip(post.excerpt),
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { type: 'article', title: post.title, description: clip(post.excerpt), images, publishedTime: post.publishedAt, authors: post.author ? [post.author] : undefined },
    twitter: { card: 'summary_large_image', title: post.title, description: clip(post.excerpt), images: post.cover ? [post.cover] : undefined },
  };
}

export default function BlogPostPage() {
  return <BlogPostClient />;
}
