'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { Clock, Tag, ArrowLeft, ArrowRight } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { blogPosts as SEED } from '@/data/blog-posts';
import { renderMarkdown } from '@/lib/markdown';
import { formatDate, initials } from '@/lib/utils';
import { ARTICLE } from '@/lib/page-texts';
import { RowText } from '@/components/home/HomeContent';
import { Sections, useWords } from '@/components/pages/PageParts';

interface Post {
  id: string; slug: string; title: string; excerpt?: string; content?: string;
  cover_image_url?: string; category: string; tags?: string[];
  author_name?: string; author_image_url?: string;
  is_published: boolean; published_at?: string; reading_time_minutes?: number;
}

const SEED_POSTS: Post[] = SEED.map(p => ({
  id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt, content: p.content, cover_image_url: p.coverImage,
  category: p.category, tags: p.tags, author_name: p.author, author_image_url: p.authorImage,
  is_published: true, published_at: p.publishedAt, reading_time_minutes: p.readingTime,
}));
const seedBySlug = (slug: string) => SEED_POSTS.find(p => p.slug === slug || p.id === slug) ?? null;

function Skeleton() {
  return (
    <div className="animate-pulse bg-surface-soft">
      <div className="h-72 sm:h-96 bg-brand-blue-100" />
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="h-14 bg-brand-blue-100 rounded-2xl" />
        <div className="h-64 bg-brand-blue-100 rounded-2xl" />
      </div>
    </div>
  );
}

function NotFound() {
  const w = useWords('article_main', ARTICLE);
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 bg-surface-soft">
      <h1 className="text-2xl font-bold text-brand-ink mb-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
        {w.notFound}
      </h1>
      <p className="text-brand-muted mb-6">{w.notFoundText}</p>
      <Link href="/blog"
        className="flex items-center gap-2 bg-brand-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-brand-blue-700 transition-colors">
        <ArrowLeft className="w-4 h-4" /> {w.backBlog}
      </Link>
    </div>
  );
}

/** “latest” (used by the editor's preview) shows the newest article. */
const LATEST = 'latest';

function Article() {
  const { slug } = useParams<{ slug: string }>();
  const w = useWords('article_main', ARTICLE);
  const [navPosts, setNavPosts] = useState<Pick<Post, 'id' | 'slug' | 'title'>[]>([]);

  const fetchPost = useCallback(async (): Promise<Post | null> => {
    try {
      if (slug === LATEST) {
        const r = await fetch('/api/admin/blog');
        const list = r.ok ? ((await r.json()) as Post[]).filter(p => p.is_published) : [];
        return list[0] ?? SEED_POSTS[0] ?? null;
      }
      const r = await fetch(`/api/admin/blog?slug=${encodeURIComponent(slug)}`);
      if (r.ok) return (await r.json()) as Post;
    } catch { /* fallthrough */ }
    return seedBySlug(slug);
  }, [slug]);

  const { data: post, loading } = useSupabaseRealtime<Post | null>(
    'blog_posts', fetchPost, slug === LATEST ? SEED_POSTS[0] ?? null : seedBySlug(slug), slug === LATEST ? undefined : `slug=eq.${slug}`,
  );

  useEffect(() => {
    fetch('/api/admin/blog')
      .then(r => r.ok ? r.json() : [])
      .then((posts: Post[]) => {
        const live = Array.isArray(posts) ? posts.filter(p => p.is_published) : [];
        setNavPosts(live.length ? live : SEED_POSTS);
      })
      .catch(() => setNavPosts(SEED_POSTS));
  }, []);

  if (loading) return <Skeleton />;
  if (!post) return <NotFound />;

  const idx      = navPosts.findIndex(p => p.slug === post.slug);
  const prevPost = idx >= 0 ? navPosts[idx + 1] : undefined;
  const nextPost = idx > 0 ? navPosts[idx - 1] : undefined;

  const coverImg  = post.cover_image_url || '/images/site/page-blog.webp';
  const authorImg = post.author_image_url || '';

  return (
    <div className="bg-surface-soft">
      {/* Cover */}
      <div className="relative h-72 sm:h-96 overflow-hidden">
        <Image src={coverImg} alt={post.title} fill className="object-cover" sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/80 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8 max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <span className="bg-brand-blue-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <Tag className="w-3 h-3" />{post.category}
            </span>
            {post.reading_time_minutes && (
              <span className="text-brand-blue-50 text-xs flex items-center gap-1">
                <Clock className="w-3 h-3" />{post.reading_time_minutes} {w.minRead}
              </span>
            )}
          </div>
          <h1 className="text-white text-2xl sm:text-4xl font-bold" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <RowText row={post} k="title" />
          </h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-brand-muted mb-8">
          <Link href="/" className="hover:text-brand-blue-600">{w.home}</Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-brand-blue-600">{w.blog}</Link>
          <span>/</span>
          <span className="text-brand-blue-600 truncate max-w-[200px]"><RowText row={post} k="title" /></span>
        </nav>

        {/* Author */}
        <div className="flex items-center gap-4 mb-8 p-4 bg-white rounded-xl shadow-sm">
          <div className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0 bg-brand-blue-600 text-white font-bold flex items-center justify-center">
            {authorImg ? <Image src={authorImg} alt={post.author_name || 'Author'} fill className="object-cover" sizes="56px" /> : initials(post.author_name || w.author)}
          </div>
          <div>
            <p className="font-bold text-brand-ink">{post.author_name || w.author}</p>
            {post.published_at && (
              <p className="text-brand-muted text-sm">
                {formatDate(post.published_at, 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
          {post.tags && post.tags.length > 0 && (
            <div className="ml-auto hidden sm:flex flex-wrap gap-1.5">
              {post.tags.slice(0, 3).map(tag => (
                <span key={tag} className="text-xs px-2 py-0.5 bg-surface-soft text-brand-body rounded-full">#{tag}</span>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <article className="bg-white rounded-2xl p-6 sm:p-10 shadow-sm article" style={{ fontFamily: 'Nunito, sans-serif' }}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content || post.excerpt || '') }} />

        {/* Navigation */}
        {(prevPost || nextPost) && (
          <div className="flex gap-4 mt-10">
            {nextPost && (
              <Link href={`/blog/${nextPost.slug}`}
                className="flex-1 flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all group">
                <ArrowLeft className="w-5 h-5 text-brand-blue-600 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-brand-muted text-xs">{w.previous}</p>
                  <p className="font-semibold text-brand-ink text-sm truncate group-hover:text-brand-blue-600 transition-colors"><RowText row={nextPost} k="title" /></p>
                </div>
              </Link>
            )}
            {prevPost && (
              <Link href={`/blog/${prevPost.slug}`}
                className="flex-1 flex items-center justify-end gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all group text-right">
                <div className="min-w-0">
                  <p className="text-brand-muted text-xs">{w.next}</p>
                  <p className="font-semibold text-brand-ink text-sm truncate group-hover:text-brand-blue-600 transition-colors"><RowText row={prevPost} k="title" /></p>
                </div>
                <ArrowRight className="w-5 h-5 text-brand-blue-600 flex-shrink-0" />
              </Link>
            )}
          </div>
        )}

        {/* Back to blog */}
        <div className="text-center mt-8">
          <Link href="/blog"
            className="inline-flex items-center gap-2 text-brand-blue-600 font-semibold hover:underline">
            <ArrowLeft className="w-4 h-4" /> {w.back}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BlogPostPage() {
  return <Sections view={{ article_main: Article }} />;
}
