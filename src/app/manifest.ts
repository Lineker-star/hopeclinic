import { BRAND } from '@/lib/brand';
import type { MetadataRoute } from 'next';

/** Installable app manifest (Android, desktop Chrome/Edge, iOS home screen). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Hope Clinic Koumé',
    short_name: 'Hope Clinic',
    description: 'Book appointments, follow your visits and get notified by Hope Clinic Koumé, Bertoua. Emergency 24/7: +237 650 441 422.',
    start_url: '/?source=app',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait',
    background_color: BRAND.white,
    theme_color: BRAND.blue600,
    lang: 'en',
    dir: 'ltr',
    categories: ['medical', 'health', 'lifestyle'],
    // The Google Play app is the same site (Trusted Web Activity); keep offering the web install too
    prefer_related_applications: false,
    related_applications: [{ platform: 'play', id: 'org.koume.hopeclinic', url: 'https://play.google.com/store/apps/details?id=org.koume.hopeclinic' }],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/badge-96.png', sizes: '96x96', type: 'image/png', purpose: 'monochrome' },
    ],
    shortcuts: [
      { name: 'Book an appointment', short_name: 'Book', url: '/booking?source=shortcut', icons: [{ src: '/icons/maskable-192.png', sizes: '192x192' }] },
      { name: 'My appointments', short_name: 'My visits', url: '/my-appointments?source=shortcut', icons: [{ src: '/icons/maskable-192.png', sizes: '192x192' }] },
      { name: 'Our doctors', short_name: 'Doctors', url: '/doctors?source=shortcut', icons: [{ src: '/icons/maskable-192.png', sizes: '192x192' }] },
      { name: 'Contact & emergency', short_name: 'Contact', url: '/contact?source=shortcut', icons: [{ src: '/icons/maskable-192.png', sizes: '192x192' }] },
    ],
    screenshots: [
      { src: '/images/app/screen-home.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Home' },
      { src: '/images/app/screen-booking.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Book an appointment' },
      { src: '/images/app/screen-wide.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Desktop app' },
    ],
  };
}
