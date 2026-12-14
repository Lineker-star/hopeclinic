import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { DEFAULT_CAMPAIGN, type CampaignConfig } from '@/lib/site-settings';
import { PAGES, type PageId } from '@/lib/pages';
import type { Obj } from '@/lib/home-content';
import type { Metadata } from 'next';
import { blogPosts } from '@/data/blog-posts';
import { doctors } from '@/data/doctors';

/** Server-side reads for metadata (link previews, titles). Never throws; falls back to built-in content. */
async function safe<T>(fn: () => Promise<T | null>, ms = 2500): Promise<T | null> {
  if (!isAdminDbConfigured()) return null;
  try {
    return await Promise.race([fn(), new Promise<null>(r => setTimeout(() => r(null), ms))]);
  } catch {
    return null;
  }
}

export async function getCampaignServer(): Promise<CampaignConfig> {
  const value = await safe(async () => {
    const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'campaign_popup').maybeSingle();
    return (data?.value ?? null) as Partial<CampaignConfig> | null;
  });
  return { ...DEFAULT_CAMPAIGN, ...(value ?? {}) };
}

/** Saved content of an edited page (with the older settings it replaces), for the first render. Kept a few seconds so a build does not ask once per page. */
const pageMemo = new Map<PageId, { at: number; value: Promise<Record<string, unknown> | null> }>();
export const forgetPages = () => pageMemo.clear();
export function getPageServer(page: PageId): Promise<Record<string, unknown> | null> {
  const memo = pageMemo.get(page);
  if (memo && Date.now() - memo.at < 5000) return memo.value;
  const { setting, older } = PAGES[page];
  const value = safe(async () => {
    const { data, error } = await supabaseAdmin.from('site_settings').select('key, value').in('key', [setting, ...older]);
    if (error || !data) return null;
    const map = Object.fromEntries(data.map(r => [r.key as string, r.value as unknown]));
    return map[setting] ? { [setting]: map[setting] } : map;
  });
  pageMemo.set(page, { at: Date.now(), value });
  return value;
}

export const pageMetadata = async (page: PageId, locale: string): Promise<Metadata> =>
  seoMetadata(PAGES[page].resolve(await getPageServer(page)).sections[`${page}_seo`] ?? {}, locale);

/** Title, description and picture chosen in the editor ("Google & sharing"). */
export function seoMetadata(seo: Obj, locale: string): Metadata {
  const own = locale === 'fr' ? seo.fr : undefined;
  const title = own?.title || String(seo.title); const description = own?.description || String(seo.description); const image = String(seo.image);
  return {
    title: { absolute: title }, description,
    ...(image ? { openGraph: { type: 'website' as const, title, description, images: [{ url: image }] }, twitter: { card: 'summary_large_image' as const, title, description, images: [image] } } : {}),
  };
}

export interface PostMeta { title: string; excerpt: string; cover: string; publishedAt?: string; author?: string }

export async function getPostMeta(slug: string): Promise<PostMeta | null> {
  const row = await safe(async () => {
    const { data } = await supabaseAdmin.from('blog_posts')
      .select('title, excerpt, cover_image_url, published_at, author_name').eq('slug', slug).eq('is_published', true).maybeSingle();
    return data;
  });
  if (row) return { title: row.title, excerpt: row.excerpt ?? '', cover: row.cover_image_url ?? '', publishedAt: row.published_at ?? undefined, author: row.author_name ?? undefined };
  const seed = blogPosts.find(p => p.slug === slug || p.id === slug);
  return seed ? { title: seed.title, excerpt: seed.excerpt, cover: seed.coverImage, publishedAt: seed.publishedAt, author: seed.author } : null;
}

export interface DoctorMeta { name: string; specialization: string; bio: string; image: string }

export async function getDoctorMeta(id: string): Promise<DoctorMeta | null> {
  const isUuid = /^[0-9a-f-]{36}$/i.test(id);
  const row = isUuid ? await safe(async () => {
    const { data } = await supabaseAdmin.from('doctors')
      .select('name, title_prefix, specialization, role, bio, image_url').eq('id', id).eq('is_active', true).maybeSingle();
    return data;
  }) : null;
  if (row) return { name: `${row.title_prefix ?? 'Dr.'} ${row.name}`, specialization: row.specialization ?? row.role ?? '', bio: row.bio ?? '', image: row.image_url ?? '' };
  const seed = doctors.find(d => d.id === id);
  return seed ? { name: `${seed.titlePrefix} ${seed.name}`, specialization: seed.specialization, bio: seed.bio, image: seed.imageUrl } : null;
}

export const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
