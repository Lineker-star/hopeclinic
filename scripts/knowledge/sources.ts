/** What the crawler may read. Change the rules here, nowhere else. */
export const USER_AGENT = 'HopeClinicKnowledgeBot/1.0 (+https://hopeclinic.koume.org/contact)';
export const DELAY_MS = 1100; // at most one page per second, one page at a time

export interface Site {
  id: 'cmfi' | 'ztf_foundation';
  origin: string;
  /** Pages to read, each in English and French (see `langPath`). */
  pages: string[];
  /** Extra pages found by following links. */
  follow: RegExp;
  /** The site puts the language in the path (/en/about) instead of the browser language. */
  langPath?: boolean;
  sitemap?: string;
  article?: RegExp;
}

export const SITES: Site[] = [
  {
    id: 'cmfi',
    origin: 'https://cmfinternational.org',
    sitemap: 'https://cmfinternational.org/sitemap.xml',
    // From the site's llms.txt and menus
    pages: ['/welcome', '/about', '/about/five-year-goal', '/founder', '/faq', '/contact', '/events', '/announcements', '/resources', '/radio'],
    follow: /^\/(about|founder|ministries|institutions|events)\/[\w-]+(\/[\w-]+)?$/,
    article: /^\/blog\/[^/]+$/, // from the sitemap
  },
  {
    id: 'ztf_foundation',
    origin: 'https://ztffoundation.org',
    pages: ['/', '/about', '/about/founder', '/about/president', '/leadership', '/departments', '/blog', '/events', '/contact'],
    follow: /^\/(about|departments|blog)\/[\w-]+$/,
    langPath: true,
  },
];

/**
 * Never read: robots.txt exclusions, accounts, and pages that hold people's personal
 * content (prayer wall, member directory, testimonies, household budgets, family) or song lyrics.
 */
export const SKIP = [/^\/(admin|api|auth|_next|private|ztf-admin-2025)(\/|$)/, /^\/(prayer|directory|impact-stories|gallery|founder\/gallery|songs|books|changelog|roadmap|profiles?|account)(\/|$)/, /^\/founder\/.*(budget|bidget|financial-record|giving|family|gallery)/];

/**
 * Sites whose Terms forbid automated extraction are deliberately NOT crawled. Their basics are
 * written by hand, with attribution and links, in data/knowledge/curated*.md.
 * If an owner grants permission or an export, add the site above.
 */
export const NOT_CRAWLED = [
  { source: 'ztf_books', url: 'https://web.ztfbooks.com/', reason: 'Terms of use forbid automated tools that scrape or download content at scale.' },
  { source: 'ztf_books', url: 'https://cmfinternational.org/books', reason: 'This catalogue is served from the ZTF Books system, so the same terms apply.' },
  { source: 'mercy_works', url: 'https://mercyworks.site/', reason: 'Terms of use forbid systematic extraction without written permission.' },
  { source: 'cmfi', url: 'https://cmfinternational.org/prayer', reason: 'Personal prayer requests.' },
  { source: 'cmfi', url: 'https://cmfinternational.org/directory', reason: 'Personal data of leaders and members.' },
  { source: 'cmfi', url: 'https://cmfinternational.org/songs', reason: 'Copyrighted lyrics.' },
  { source: 'ztf_foundation', url: 'https://ztffoundation.org/en/profiles', reason: 'Personal profiles.' },
];

/** Requests that would distort the site's own statistics, or are useless to a reader of text. */
export const BLOCK_URL = /trackevents|analytics|increment_|visitor|cdn-cgi\/rum|blog_comments|google-analytics|googletagmanager|facebook\.net/i;
export const BLOCK_TYPES = new Set(['image', 'media', 'font']);
