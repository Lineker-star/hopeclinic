/**
 * Pages edited with the live editor (src/components/admin/PageEditor.tsx).
 * To add one: describe its sections (like about-content.ts), list it here, and draw it with <PageProvider>.
 */
import { SECTIONS, legacySettings, normalizeHome, resolveHome, type HomeContent, type SectionDef } from './home-content.ts';
import { ABOUT_SECTIONS, legacyAbout, normalizeAbout, resolveAbout } from './about-content.ts';

export interface EditablePage {
  title: string;
  /** Address on the website */
  path: string;
  /** Row of `site_settings` holding the content (readable by visitors) */
  setting: string;
  /** Row holding the published versions (admins only: never add it to PUBLIC_SETTING_KEYS) */
  history: string;
  /** Older rows used until the first publication, and refreshed at each one */
  older: string[];
  sections: SectionDef[];
  normalize: (raw: unknown) => HomeContent;
  resolve: (map: Record<string, unknown> | null | undefined) => HomeContent;
  legacy: (c: HomeContent) => { key: string; value: unknown }[];
}

export const PAGES = {
  home: { title: 'Homepage', path: '/', setting: 'home_page', history: 'homepage_history', older: ['home_hero', 'home_hero_images', 'home_stats'], sections: SECTIONS, normalize: normalizeHome, resolve: resolveHome, legacy: legacySettings },
  about: { title: 'About page', path: '/about', setting: 'about_page', history: 'aboutpage_history', older: ['home_about_page'], sections: ABOUT_SECTIONS, normalize: normalizeAbout, resolve: resolveAbout, legacy: legacyAbout },
} satisfies Record<string, EditablePage>;
export type PageId = keyof typeof PAGES;
export const isPageId = (v: unknown): v is PageId => typeof v === 'string' && Object.hasOwn(PAGES, v);
