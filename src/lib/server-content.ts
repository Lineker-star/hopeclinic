import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { DEFAULT_CAMPAIGN, type CampaignConfig } from '@/lib/site-settings';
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

/** Saved homepage content (and the older settings it replaces), for the first render. Kept a few seconds so a build does not ask once per page. */
const HOME_KEYS = ['home_page', 'home_hero', 'home_hero_images', 'home_stats'];
let homeMemo: { at: number; value: Promise<Record<string, unknown> | null> } | null = null;
export const forgetHome = () => { homeMemo = null; };
export function getHomeServer(): Promise<Record<string, unknown> | null> {
  if (homeMemo && Date.now() - homeMemo.at < 5000) return homeMemo.value;
  const value = safe(async () => {
    const { data, error } = await supabaseAdmin.from('site_settings').select('key, value').in('key', HOME_KEYS);
    if (error || !data) return null;
    const map = Object.fromEntries(data.map(r => [r.key as string, r.value as unknown]));
    return map.home_page ? { home_page: map.home_page } : map;
  });
  homeMemo = { at: Date.now(), value };
  return value;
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
