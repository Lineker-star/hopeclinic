import type { NextRequest } from 'next/server';

/**
 * Small in-memory rate limiter for public endpoints. Per server instance, so it
 * is a speed bump against scripted abuse, not a hard guarantee.
 */
const buckets = new Map<string, number[]>();

export function clientIp(req: NextRequest) {
  return (req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
}

/** Records a hit and returns true when `key` exceeded `limit` hits within `windowMs`. */
export function tooManyRequests(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter(t => now - t < windowMs);
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k);
  }
  return hits.length > limit;
}
