/**
 * Client helpers for reading public content through the site's API routes.
 * Each returns `null` when the API/database is unavailable so callers can fall
 * back to built-in content.
 */
const ENDPOINTS: Record<string, string> = {
  departments: '/api/admin/departments',
  doctors: '/api/admin/doctors',
  staff: '/api/admin/staff',
  blog_posts: '/api/admin/blog',
  gallery_items: '/api/admin/gallery',
  hope_clinic_locations: '/api/admin/network',
  testimonials: '/api/admin/testimonials',
  partners: '/api/admin/partners',
  news_bar: '/api/admin/news-bar',
};

export async function fetchList<T = Record<string, unknown>>(table: string): Promise<T[] | null> {
  const url = ENDPOINTS[table];
  if (!url) return null;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? (data as T[]) : null;
  } catch {
    return null;
  }
}

export async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Active rows from an API list, or the fallback when the list is empty/unavailable. */
export async function listOrFallback<T>(table: string, fallback: T[], keep: (row: Record<string, unknown>) => boolean = r => r.is_active !== false): Promise<T[]> {
  const rows = await fetchList<Record<string, unknown>>(table);
  const active = (rows ?? []).filter(keep);
  return active.length ? (active as T[]) : fallback;
}
