'use client';
import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

/** Hosts configured in next.config.ts images.remotePatterns (optimised). */
const OPTIMISED_HOSTS = [/^images\.unsplash\.com$/, /^res\.cloudinary\.com$/, /^lh3\.googleusercontent\.com$/, /\.supabase\.co$/];

export const PLACEHOLDER_IMAGE = '/images/site/placeholder.svg';

function needsUnoptimized(src: string): boolean {
  if (src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:')) return src.startsWith('data:') || src.startsWith('blob:');
  try {
    const { hostname } = new URL(src);
    return !OPTIMISED_HOSTS.some(re => re.test(hostname));
  } catch {
    return true;
  }
}

/**
 * Drop-in replacement for next/image that:
 *  - never crashes on an empty src (shows a branded placeholder),
 *  - falls back to the placeholder if the image fails to load,
 *  - serves admin-uploaded images from any https host (unoptimised) instead of
 *    throwing "hostname is not configured".
 */
export default function SafeImage({ src, alt, unoptimized, onError, ...rest }: ImageProps) {
  const initial = typeof src === 'string' ? (src.trim() || PLACEHOLDER_IMAGE) : src;
  // Remember which src failed; a new src automatically gets a fresh attempt.
  const [failed, setFailed] = useState<unknown>(null);
  const current = failed !== null && failed === initial ? PLACEHOLDER_IMAGE : initial;

  const isString = typeof current === 'string';
  return (
    <Image
      {...rest}
      src={current}
      alt={alt ?? ''}
      unoptimized={unoptimized ?? (isString ? needsUnoptimized(current as string) : false)}
      onError={(e) => {
        if (current !== PLACEHOLDER_IMAGE) setFailed(initial);
        onError?.(e);
      }}
    />
  );
}
