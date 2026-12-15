'use client';
import { useState, type ComponentType } from 'react';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { Clock, Tag, ArrowRight, Search } from 'lucide-react';
import { blogPosts as SEED } from '@/data/blog-posts';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import NewsletterForm from '@/components/common/NewsletterForm';
import { formatDate } from '@/lib/utils';
import { RowText, useHome, useSection } from '@/components/home/HomeContent';
import { Banner, Sections, display } from './PageParts';

interface Post {
  id: string; slug: string; title: string; excerpt: string; cover_image_url?: string; category: string; author_name?: string; author_image_url?: string;
  published_at?: string; reading_time_minutes?: number; is_featured?: boolean; title_translations?: unknown; excerpt_translations?: unknown;
}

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

/** Every text of a post the visitor may search: the English and the French typed in the admin. */
const searchable = (p: Post) => [p.title, p.excerpt, ...[p.title_translations, p.excerpt_translations].map(t => (t as { fr?: string } | null)?.fr ?? '')].join(' ').toLowerCase();

const Hero = () => <Banner id="blog_hero" />;

function Articles() {
  const sec = useSection('blog_list');
  const { fr } = useHome();
  const [activeCategory, setActiveCategory] = useState('');
  const [query, setQuery] = useState('');
  const { data: posts, loading } = useSupabaseRealtime<Post[]>('blog_posts', fetchPosts, seedPosts);

  const groups = sec.list('groups').filter(g => g.has('category'));
  const label = (category: string) => groups.find(g => g.s('category') === category)?.t('label') ?? category;
  const minutes = (p: Post) => <><Clock className="w-3 h-3" />{p.reading_time_minutes ?? 5} {sec.t('minutes')}</>;
  const featured = sec.on('featured') ? posts.find(p => p.is_featured) ?? posts[0] : undefined;

  const q = query.trim().toLowerCase();
  const filtered = posts.filter(p => (!activeCategory || p.category === activeCategory) && (!q || searchable(p).includes(q)));
  const filters = [{ id: '', name: sec.t('all') }, ...groups.map(g => ({ id: g.s('category'), name: g.t('label') }))];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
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

      {!loading && featured && (
        <Link href={`/blog/${featured.slug}`} className="group block mb-10">
          <div className="relative rounded-2xl overflow-hidden shadow-xl h-72 sm:h-96">
            <Image src={featured.cover_image_url ?? ''} alt={featured.title} fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="100vw" priority />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-blue-700/95 via-brand-blue-700/70 to-transparent" />
            <div className="absolute inset-0 p-8 flex flex-col justify-end max-w-2xl">
              {sec.has('featured_label') && (
                <span className="inline-flex items-center gap-1 bg-brand-yellow-400 text-brand-ink text-xs font-bold px-2.5 py-1 rounded-full mb-3 w-fit">{sec.t('featured_label')}</span>
              )}
              <h2 className="text-white text-2xl sm:text-3xl font-bold mb-2 group-hover:text-brand-yellow-300 transition-colors" style={display}><RowText row={featured} k="title" /></h2>
              <p className="text-brand-blue-50 text-sm line-clamp-2"><RowText row={featured} k="excerpt" /></p>
              <div className="flex items-center gap-3 mt-3 text-brand-blue-50 text-xs">
                <span className="flex items-center gap-1">{minutes(featured)}</span>
                <span>•</span>
                <span>{formatDate(featured.published_at, fr ? 'fr-FR' : undefined)}</span>
              </div>
            </div>
          </div>
        </Link>
      )}

      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder={sec.s('search')} aria-label={sec.s('search')}
            className="w-full pl-9 pr-4 py-2.5 border border-brand-blue-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/30 focus:border-brand-blue-600 bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((f, n) => (
            <button key={`${f.id}-${n}`} onClick={() => setActiveCategory(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                activeCategory === f.id ? 'bg-brand-blue-700 text-white' : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600 hover:text-brand-blue-700'
              }`}>
              {f.name}
            </button>
          ))}
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="text-center py-16 text-brand-muted"><p className="text-lg">{sec.t('empty')}</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map(post => (
            <article key={post.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all group border border-brand-blue-100 hover:border-brand-blue-600">
              <div className="relative h-48 overflow-hidden">
                <Image src={post.cover_image_url ?? ''} alt={post.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                <div className="absolute top-3 left-3">
                  <span className="bg-brand-blue-700 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"><Tag className="w-3 h-3" />{label(post.category)}</span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-brand-muted text-xs mb-2">
                  {minutes(post)}
                  <span>•</span>
                  {formatDate(post.published_at, fr ? 'fr-FR' : undefined)}
                </div>
                <h3 className="font-bold text-brand-ink text-base mb-2 line-clamp-2 group-hover:text-brand-blue-700 transition-colors" style={display}><RowText row={post} k="title" /></h3>
                <p className="text-brand-body text-sm mb-4 line-clamp-3"><RowText row={post} k="excerpt" /></p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="relative w-7 h-7 rounded-full overflow-hidden bg-brand-blue-50">
                      <Image src={post.author_image_url ?? ''} alt={post.author_name ?? ''} fill className="object-cover" sizes="28px" />
                    </div>
                    <span className="text-brand-body text-xs font-medium truncate max-w-[100px]">{post.author_name ?? ''}</span>
                  </div>
                  <Link href={`/blog/${post.slug}`} className="inline-flex items-center gap-1 text-brand-blue-700 text-sm font-semibold hover:text-brand-blue-600 transition-colors">
                    {sec.t('read')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Newsletter() {
  const sec = useSection('blog_newsletter');
  return (
    <section className="py-14 bg-brand-blue-700 text-white">
      <div className="max-w-xl mx-auto px-4 text-center">
        {sec.has('title') && <h2 className="text-2xl font-bold mb-2" style={display}>{sec.t('title')}</h2>}
        {sec.has('text') && <p className="text-brand-blue-50 text-sm mb-6">{sec.t('text')}</p>}
        <NewsletterForm source="blog" />
      </div>
    </section>
  );
}

const VIEW: Record<string, ComponentType> = { blog_hero: Hero, blog_list: Articles, blog_newsletter: Newsletter };
export default function BlogSections() {
  return <Sections view={VIEW} />;
}
