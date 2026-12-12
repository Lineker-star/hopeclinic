'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { blogPosts as SEED } from '@/data/blog-posts';
import { Clock, Tag, ArrowRight, Search } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import NewsletterForm from '@/components/common/NewsletterForm';
import { formatDate } from '@/lib/utils';

const categories = ['All', 'Events & Campaigns', 'Health Awareness', 'Clinic News', 'Medical Achievements', 'Partnerships'];

interface Post { id: string; slug: string; title: string; excerpt: string; cover_image_url?: string; coverImage?: string; category: string; author_name?: string; author?: string; author_image_url?: string; authorImage?: string; published_at?: string; publishedAt?: string; reading_time_minutes?: number; readingTime?: number }

const seedPosts: Post[] = SEED.map(p => ({ id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt, cover_image_url: p.coverImage, category: p.category, author_name: p.author, author_image_url: p.authorImage, published_at: p.publishedAt, reading_time_minutes: p.readingTime }));

async function fetchPosts(): Promise<Post[]> {
  try {
    const res = await fetch('/api/admin/blog');
    if (res.ok) {
      const data = await res.json() as (Post & { is_published?: boolean })[];
      const published = data.filter(p => p.is_published !== false);
      if (published.length > 0) return published;
    }
  } catch (e) {
    console.warn('[fetchPosts] falling back to built-in posts', e);
  }
  return seedPosts;
}

export default function BlogPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');

  const { data: posts, loading } = useSupabaseRealtime<Post[]>('blog_posts', fetchPosts, seedPosts);

  const filtered = posts.filter((p) => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesQ   = !query || p.title.toLowerCase().includes(query.toLowerCase()) || (p.excerpt ?? '').toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQ;
  });

  return (
    <div className="bg-surface-soft">
      {/* Hero */}
      <div className="page-hero relative py-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/site/page-blog.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
          <span className="brand-kicker">Stay Informed</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            News &amp; Articles
          </h1>
          <p className="text-brand-blue-50">Health tips, clinic news and community stories from Hope Clinic Koumé</p>
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50">
            <Link href="/" className="hover:text-brand-yellow-300">Home</Link>
            <span>/</span>
            <span className="font-bold text-white">Blog</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Loading skeleton */}
        {loading && (
          <div className="animate-pulse space-y-6 mb-10">
            <div className="h-72 sm:h-96 bg-brand-blue-50 rounded-2xl" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden border border-brand-blue-100">
                  <div className="h-48 bg-brand-blue-50" />
                  <div className="p-5 space-y-2">
                    <div className="h-3 bg-brand-blue-50 rounded w-1/3" />
                    <div className="h-4 bg-brand-blue-50 rounded w-3/4" />
                    <div className="h-3 bg-brand-blue-50 rounded" />
                    <div className="h-3 bg-brand-blue-50 rounded w-5/6" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Featured */}
        {!loading && posts.length > 0 && (
        <Link href={`/blog/${posts[0]?.slug ?? ""}`} className="group block mb-10">
          <div className="relative rounded-2xl overflow-hidden shadow-xl h-72 sm:h-96">
            <Image src={(posts[0]?.cover_image_url ?? posts[0]?.coverImage ?? "")} alt={(posts[0]?.title ?? "")}
              fill className="object-cover group-hover:scale-105 transition-transform duration-700"
              sizes="100vw" priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-blue-700/95 via-brand-blue-700/70 to-transparent" />
            <div className="absolute inset-0 p-8 flex flex-col justify-end max-w-2xl">
              <span className="inline-flex items-center gap-1 bg-brand-yellow-400 text-brand-ink text-xs font-bold px-2.5 py-1 rounded-full mb-3 w-fit">
                ⭐ Featured
              </span>
              <h2 className="text-white text-2xl sm:text-3xl font-bold mb-2 group-hover:text-brand-yellow-300 transition-colors"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                {(posts[0]?.title ?? "")}
              </h2>
              <p className="text-brand-blue-50 text-sm line-clamp-2">{(posts[0]?.excerpt ?? "")}</p>
              <div className="flex items-center gap-3 mt-3 text-brand-blue-50 text-xs">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{(posts[0]?.reading_time_minutes ?? posts[0]?.readingTime ?? 5)} min read</span>
                <span>•</span>
                <span>{formatDate(posts[0]?.published_at ?? posts[0]?.publishedAt)}</span>
              </div>
            </div>
          </div>
        </Link>
        )}

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
            <input
              type="text" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-9 pr-4 py-2.5 border border-brand-blue-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/30 focus:border-brand-blue-600 bg-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeCategory === cat
                    ? 'bg-brand-blue-700 text-white'
                    : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600 hover:text-brand-blue-700'
                }`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Posts Grid */}
        {!loading && filtered.length === 0 ? (
          <div className="text-center py-16 text-brand-muted">
            <p className="text-lg">No articles found matching your search.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((post) => (
              <article key={post.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all group border border-brand-blue-100 hover:border-brand-blue-600">
                <div className="relative h-48 overflow-hidden">
                  <Image src={(post.cover_image_url ?? post.coverImage ?? "")} alt={post.title}
                    fill className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="bg-brand-blue-700 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Tag className="w-3 h-3" />{post.category}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-brand-muted text-xs mb-2">
                    <Clock className="w-3 h-3" />{(post.reading_time_minutes ?? post.readingTime ?? 5)} min read
                    <span>•</span>
                    {formatDate(post.published_at ?? post.publishedAt)}
                  </div>
                  <h3 className="font-bold text-brand-ink text-base mb-2 line-clamp-2 group-hover:text-brand-blue-700 transition-colors"
                    style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                    {post.title}
                  </h3>
                  <p className="text-brand-body text-sm mb-4 line-clamp-3">{post.excerpt}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="relative w-7 h-7 rounded-full overflow-hidden bg-brand-blue-50">
                        <Image src={(post.author_image_url ?? post.authorImage ?? "")} alt={(post.author_name ?? post.author ?? "")} fill className="object-cover" sizes="28px" />
                      </div>
                      <span className="text-brand-body text-xs font-medium truncate max-w-[100px]">{(post.author_name ?? post.author ?? "")}</span>
                    </div>
                    <Link href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1 text-brand-blue-700 text-sm font-semibold hover:text-brand-blue-600 transition-colors">
                      Read <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Newsletter */}
      <section className="py-14 bg-brand-blue-700 text-white">
        <div className="max-w-xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Stay Updated
          </h2>
          <p className="text-brand-blue-50 text-sm mb-6">Subscribe to receive health tips and news from Hope Clinic Koumé</p>
          <NewsletterForm source="blog" />
        </div>
      </section>
    </div>
  );
}
