import type { MetadataRoute } from 'next';

const BASE = (process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin-hck-2025', '/api/', '/feedback', '/fr/feedback'] }],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
