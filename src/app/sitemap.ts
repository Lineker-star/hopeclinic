import type { MetadataRoute } from 'next';
import { blogPosts } from '@/data/blog-posts';
import { doctors } from '@/data/doctors';

const BASE = (process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages = ['', '/about', '/services', '/doctors', '/staff', '/booking', '/blog', '/gallery', '/hope-clinics-network', '/contact', '/dashboard', '/app', '/privacy'];
  return [
    ...pages.map(p => ({
      url: `${BASE}${p}`,
      lastModified: now,
      changeFrequency: p === '' || p === '/blog' ? ('daily' as const) : ('weekly' as const),
      priority: p === '' ? 1 : p === '/booking' ? 0.9 : 0.7,
      alternates: { languages: { fr: `${BASE}/fr${p}` } },
    })),
    ...doctors.filter(d => d.isActive).map(d => ({ url: `${BASE}/doctors/${d.id}`, lastModified: now, priority: 0.6 })),
    ...blogPosts.map(b => ({ url: `${BASE}/blog/${b.slug}`, lastModified: new Date(b.publishedAt), priority: 0.6 })),
  ];
}
