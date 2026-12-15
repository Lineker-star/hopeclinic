/**
 * The whole homepage as data: every text, picture, button, list and the order of the sections.
 *
 * One schema (SECTIONS + BLOCK_FIELDS) drives three things at once:
 *   - the website (src/components/home/*) and the app home screen,
 *   - the editor (Admin → Homepage), which draws its forms from it,
 *   - the server check before saving (normalizeHome).
 * To make something new editable: add a field here with its default, then use it in the component.
 *
 * Saved in `site_settings.home_page`. Until the first save, the older `home_hero`,
 * `home_hero_images` and `home_stats` settings are used; they are still refreshed at each publish.
 *
 * No `@/` imports: the unit tests load this file directly with Node.
 */
import { APP } from './app-i18n.ts';
import { words } from './page-words.ts';
import { BOXES } from './page-texts.ts';

/* ───────────── Schema ───────────── */

interface Base { k: string; label: string; hint?: string; /** Custom blocks: only shown for these kinds */ when?: string[] }
export type Field = Base & (
  | { type: 'text' | 'area'; max?: number; /** not translatable (names, figures…) */ plain?: boolean }
  | { type: 'image' | 'link' | 'icon' | 'toggle' | 'color' }
  | { type: 'number'; min: number; max: number }
  | { type: 'select'; options: [string, string][] }
  | { type: 'list'; one: string; item: Field[]; max: number }
);
export interface Obj { [k: string]: unknown; /** French versions of the texts (empty = automatic translation) */ fr?: Record<string, string> }

export interface SectionDef {
  id: string; label: string; help: string; fields: Field[]; defaults: Obj;
  /** Header, footer, app screen, search preview: not part of the movable page sections */
  fixed?: boolean;
  /** Content kept in another admin page and shown in this section */
  linked?: 'departments' | 'doctors' | 'blog' | 'testimonials' | 'partners' | 'hours' | 'campaign' | 'news' | 'staff' | 'gallery' | 'network';
  /** Uses the contact details of Site Settings */
  settings?: boolean;
}

export const ICONS = ['phone', 'scissors', 'flask', 'shield', 'heart', 'heart-pulse', 'stethoscope', 'baby', 'ambulance', 'hospital', 'pill', 'syringe', 'microscope', 'brain', 'eye', 'bone', 'activity', 'users', 'hand-heart', 'cross', 'book', 'calendar', 'clock', 'map-pin', 'mail', 'message', 'star', 'check', 'award', 'globe', 'truck', 'sparkles', 'megaphone', 'gift', 'sun', 'leaf', 'home', 'graduation', 'smartphone', 'info'] as const;

export const text = (k: string, label: string, max = 160, hint?: string): Field => ({ k, label, type: 'text', max, hint });
export const area = (k: string, label: string, hint?: string, max = 1500): Field => ({ k, label, type: 'area', max, hint });
export const plain = (k: string, label: string, hint?: string): Field => ({ k, label, type: 'text', max: 80, plain: true, hint });
export const image = (k: string, label: string, hint?: string): Field => ({ k, label, type: 'image', hint });
export const link = (k: string, label: string): Field => ({ k, label, type: 'link' });
export const toggle = (k: string, label: string, hint?: string): Field => ({ k, label, type: 'toggle', hint });
export const color = (k: string, label: string, hint?: string): Field => ({ k, label, type: 'color', hint });
export const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const focus: Field = { k: 'focus', label: 'Keep in view', type: 'select', options: [['center', 'Centre'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']] };
export const buttons = (max = 4): Field => ({
  k: 'buttons', label: 'Buttons', type: 'list', one: 'Button', max,
  item: [text('label', 'Text', 60), link('href', 'Opens'), { k: 'style', label: 'Look', type: 'select', options: [['primary', 'Yellow (main)'], ['secondary', 'White / outline'], ['blue', 'Blue'], ['red', 'Red (emergency)']] }],
});
const links = (k: string, label: string, max = 20): Field => ({ k, label, type: 'list', one: 'Link', max, item: [text('label', 'Text', 60), link('href', 'Opens')] });
const L = (label: string, href: string) => ({ label, href });

/** The title banner every page starts with, and what Google shows for it. */
export const banner = (page: string, defaults: Obj): SectionDef => ({
  id: `${page}_hero`, label: 'Top banner', help: 'Title of the page over a photo.',
  fields: [text('kicker', 'Badge', 80), text('title', 'Title'), text('text', 'Subtitle'), image('image', 'Background photo'), focus, text('crumb', 'Name of the page in “Home / …”', 40)],
  defaults: { focus: 'center', ...defaults },
});
export const seo = (page: string, title: string, description: string): SectionDef => ({
  id: `${page}_seo`, fixed: true, label: 'Google & sharing', help: 'What Google, WhatsApp and Facebook show for this page.',
  fields: [text('title', 'Title', 120), area('description', 'Description', 'About 150 characters.', 300), image('image', 'Picture', 'Best size: 1200 × 630.')],
  defaults: { title, description, image: '' },
});

const heading = [text('eyebrow', 'Small label above the title', 80), text('title', 'Title'), area('text', 'Introduction')];

const en = APP.en; const fr = APP.fr;

export const SECTIONS: SectionDef[] = [
  {
    id: 'hero', label: 'Welcome banner', help: 'The first screen: photos, main message and buttons.',
    fields: [
      text('badge', 'Badge', 100), text('title', 'Main title'), area('subtitle', 'Subtitle'), buttons(),
      { k: 'images', label: 'Background photos', type: 'list', one: 'Photo', max: 12, hint: 'Wide photos work best (1920 × 1080).', item: [image('url', 'Photo'), focus, toggle('on', 'Shown')] },
      { k: 'seconds', label: 'Seconds per photo', type: 'number', min: 2, max: 30 },
      toggle('show_app', 'Show the “Get the app” buttons'),
      toggle('show_emergency', 'Show the emergency number', 'The number itself is in Settings → Site Settings.'),
      text('emergency_label', 'Text before the emergency number', 60),
    ],
    defaults: {
      badge: 'CMFI Mercy Works — Hope Clinic Koumé', title: 'Quality Medical Care at Our Modern Clinic',
      subtitle: 'With our modern facilities and skilled medical staff, we provide quality care in a comfortable and healing environment.',
      buttons: [{ ...L('Book Appointment', '/booking'), style: 'primary' }, { ...L('View Our Services', '/services'), style: 'secondary' }],
      images: ['surgery', 'neonatal', 'ward-round', 'laboratory', 'dental'].map(n => ({ url: `/images/site/hero-${n}.webp`, focus: 'center', on: true })),
      seconds: 5.5, show_app: true, show_emergency: true, emergency_label: 'Emergency 24/7:',
    },
  },
  {
    id: 'app', label: 'Get the app', help: 'Invites visitors to install the Hope Clinic app.',
    fields: [
      text('kicker', 'Badge', 80), text('title', 'Title'), area('text', 'Text'),
      { k: 'points', label: 'Advantages', type: 'list', one: 'Advantage', max: 8, item: [text('text', 'Text', 120)] },
      text('note', 'Small note under the buttons', 120),
      text('android', 'Platforms: phones', 40), text('ios', 'Platforms: Apple', 40), text('desktop', 'Platforms: computers', 60),
      image('image', 'Background on computers', 'Wide picture; the left side sits under the text.'), toggle('mobile_own', 'Use a different photo on phones and tablets', 'Off: phones and tablets show the same photo as computers.'), image('image_mobile', 'Photo on phones and tablets', 'Used only when the switch above is on.'),
      toggle('show_phone', 'Show the phone with the app screen'), image('screen', 'Picture inside the phone'),
      toggle('show_qr', 'Show the QR code'), text('scan', 'Text under the QR code', 60),
    ],
    defaults: {
      kicker: en.promoKicker, title: en.promoTitle, text: en.promoText, note: en.autoUpdate, scan: en.promoScan,
      points: en.promoPoints.map((p, i) => ({ text: p, fr: { text: fr.promoPoints[i] } })),
      image: '/images/site/app-garden-care.webp', mobile_own: false, image_mobile: '',
      show_phone: true, screen: '/images/app/screen-home.png', show_qr: true,
      android: 'Android', ios: 'iPhone · iPad', desktop: 'Windows · Mac · Chromebook',
      fr: { kicker: fr.promoKicker, title: fr.promoTitle, text: fr.promoText, note: fr.autoUpdate, scan: fr.promoScan },
    },
  },
  {
    id: 'campaign', label: 'Health campaign', linked: 'campaign', help: 'Appears by itself while the main campaign is announced or running, and disappears when it ends.',
    fields: [text('theme_label', 'Word before the theme', 40), text('details_label', 'Second button', 60)],
    defaults: { theme_label: 'Thème :', details_label: 'View flyer & details' },
  },
  {
    id: 'stats', label: 'Figures', help: 'Your impact in numbers. The assistant also uses these figures.',
    fields: [
      text('kicker', 'Badge', 80), text('title', 'Title'),
      { k: 'items', label: 'Figures', type: 'list', one: 'Figure', max: 12, item: [plain('value', 'Number', 'For example 68,791+'), text('label', 'Label', 80)] },
    ],
    defaults: {
      kicker: '10 Years of Excellence', title: 'Our Impact in Numbers',
      items: [['68,791', 'Patients Treated (10 yrs)'], ['1,135+', 'Surgeries Performed'], ['1,576+', 'Births / Deliveries'], ['87', 'Dedicated Staff'], ['15', 'Hope Clinics Worldwide'], ['23', 'Health Campaigns']].map(([value, label]) => ({ value, label })),
    },
  },
  {
    id: 'welcome', label: 'Welcome / who we are', help: 'Photo and presentation of the clinic.',
    fields: [
      image('image', 'Photo'), focus, text('image_alt', 'Description of the photo (for blind visitors and Google)'),
      text('card_title', 'Card on the photo: title', 40), text('card_text', 'Card on the photo: text', 60),
      text('eyebrow', 'Small label above the title', 80), text('title', 'Title'), text('tagline', 'Tagline'),
      area('text', 'Text', 'Leave an empty line to start a new paragraph.', 4000),
      { k: 'items', label: 'Strong points', type: 'list', one: 'Point', max: 8, item: [{ k: 'icon', label: 'Icon', type: 'icon' }, text('label', 'Text', 80)] },
      buttons(3), text('signature', 'Signature', 100),
    ],
    defaults: {
      image: '/images/site/welcome-team.webp', focus: 'center', image_alt: 'Hope Clinic Koumé medical team on the ward round',
      card_title: 'Est. 2015', card_text: 'Hope Clinic Koumé', eyebrow: 'Since 2015', title: 'Welcome to Hope Clinic Koumé', tagline: 'Quality Medical Care for Optimal Health',
      text: 'At Hope Clinic, we are dedicated to providing quality medical care in a modern and innovative setting. From our modern facilities to our expert medical staff, we strive to offer our patients the highest quality of care and a comfortable healing environment.\n\nUnder the Mercy Works Department of CMFI and the vision of the Zacharias Tanee Fomum Foundation, Hope Clinic Koumé has grown to serve 800+ patients monthly across 4 modern pavilions with 87 dedicated staff.',
      items: [['phone', '24/7 Emergency Care'], ['scissors', 'Surgical Procedures'], ['flask', 'Advanced Diagnostics'], ['shield', 'Compassionate Care']].map(([icon, label]) => ({ icon, label })),
      buttons: [{ ...L('Learn More About Us', '/about'), style: 'blue' }], signature: '— Dr. Ginette Bekolo, Director',
    },
  },
  {
    id: 'departments', label: 'Departments', linked: 'departments', help: 'Cards of the first departments of your list.',
    fields: [...heading, { k: 'count', label: 'Number of cards', type: 'number', min: 1, max: 24 }, text('more', 'Link on each card', 40), buttons(2)],
    defaults: {
      eyebrow: 'What We Offer', title: 'Our Departments', text: 'Comprehensive healthcare services — delivered with excellence and compassion for every soul',
      count: 6, more: 'Learn More', buttons: [{ ...L('View All Services', '/services'), style: 'secondary' }],
    },
  },
  {
    id: 'hours', label: 'Working hours', linked: 'hours', help: 'Opening times over a photo.',
    fields: [
      text('eyebrow', 'Badge', 80), text('title', 'Title'), text('summary', 'Text before the hours summary', 80), image('image', 'Background photo'),
      text('emergency', 'Emergency message', 120), text('call', 'Word before the number', 40), text('book', 'Button on each day', 30),
    ],
    defaults: { eyebrow: 'Opening Times', title: 'Working Hours', summary: 'Onsite consultations:', image: '/images/site/page-contact.webp', emergency: 'Emergency services available 24/7', call: '— Call', book: 'Book' },
  },
  {
    id: 'doctors', label: 'Doctors', linked: 'doctors', help: 'Your featured doctors (or the first ones when none is featured).',
    fields: [...heading, { k: 'count', label: 'Number of doctors', type: 'number', min: 1, max: 12 }, toggle('stars', 'Show the stars on the photos'), text('more', 'Button on each card', 40), buttons(2)],
    defaults: {
      eyebrow: 'Meet Our Team', title: 'Our Dedicated Doctors', text: 'Expert medical professionals committed to your wellbeing and healing', count: 3, stars: true,
      more: 'View Profile & Book', buttons: [{ ...L('View All Doctors', '/doctors'), style: 'secondary' }],
    },
  },
  {
    id: 'emergency', label: 'Emergency banner', linked: 'hours', help: 'Message with the emergency number (the number is in Settings → Site Settings).',
    fields: [text('title', 'Title'), area('text', 'Text')],
    defaults: { title: 'Emergency? We’re Here for You — 24/7', text: 'Our emergency team is always ready. Don’t wait — call immediately.' },
  },
  {
    id: 'blog', label: 'News & articles', linked: 'blog', help: 'Your latest published articles.',
    fields: [...heading, { k: 'count', label: 'Number of articles', type: 'number', min: 1, max: 12 }, text('more', 'Link on each card', 40), buttons(2)],
    defaults: {
      eyebrow: 'Stay Informed', title: 'Health News & Updates', text: 'Health tips, events, and the latest news from Hope Clinic Koumé', count: 3, more: 'Read',
      buttons: [{ ...L('View All Articles', '/blog'), style: 'secondary' }],
    },
  },
  {
    id: 'testimonials', label: 'Patient stories', linked: 'testimonials', help: 'Testimonials, one at a time.',
    fields: heading, defaults: { eyebrow: 'Patient Stories', title: 'What Our Patients Say', text: '' },
  },
  {
    id: 'mercy', label: 'Mercy Works', help: 'The ministry behind the clinic, with a quote and logos.',
    fields: [
      text('eyebrow', 'Badge', 80), text('title', 'Title'), text('tagline', 'Tagline'), area('quote', 'Quote'), text('author', 'Author of the quote'), area('text', 'Text'), buttons(),
      { k: 'logos', label: 'Logos', type: 'list', one: 'Logo', max: 12, item: [image('image', 'Logo'), text('label', 'Name', 60), link('href', 'Opens (optional)')] },
    ],
    defaults: {
      eyebrow: 'Our Foundation', title: 'Part of the Mercy Works Department', tagline: 'CMFI — Christian Missionary Fellowship International',
      quote: 'We thank the Lord for allowing us to show His compassion to many who come to Mercy Works to solve one problem or another... By His grace we have committed ourselves to do more. Help us Lord.',
      author: '— Dr. Victor ANDOSEH, Head of Mercy Works, CMFI/CMCI',
      text: 'Hope Clinic Koumé operates alongside LOVE HOMES (orphan care) and MADES (prison ministry) under the Mercy Works Department, fulfilling the vision of the Zacharias Tanee Fomum Foundation.',
      buttons: [{ ...L('Learn About Mercy Works', 'https://www.mercyworks.site'), style: 'primary' }, { ...L('ZTF Foundation', 'https://www.ztffoundation.org'), style: 'secondary' }],
      logos: [['/images/partners/mercy-works.webp', 'Mercy Works Dept.'], ['/images/partners/cmci.webp', 'CMFI / CMCI'], ['/images/ZTF Image 02.png', 'ZTF Foundation'], ['/images/Hope_Clinic_logo.jpg', 'Hope Clinic Network']].map(([i, label]) => ({ image: i, label, href: '' })),
    },
  },
  {
    id: 'partners', label: 'Partners', linked: 'partners', help: 'Logos of your partners.',
    fields: [...heading, toggle('color', 'Logos always in colour', 'Off: grey until the mouse is over them.')],
    defaults: { eyebrow: 'Partners & Affiliations', title: 'Our Network of Partners', text: '', color: false },
  },
  {
    id: 'cta', label: 'Book now', help: 'Last call to book, over a photo.',
    fields: [text('badge', 'Badge', 80), text('title', 'Title'), area('text', 'Text'), image('image', 'Background photo'), buttons(3), toggle('show_call', 'Show the call button'), text('call', 'Word before the number', 30), text('note', 'Small note')],
    defaults: {
      badge: 'Healthcare for Everyone', title: 'Book Your Appointment Today', text: 'Take the first step towards better health. Our dedicated team is ready to care for you.',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1400&auto=format&fit=crop',
      buttons: [{ ...L('Book Now Online', '/booking'), style: 'primary' }], show_call: true, call: 'Call', note: 'No account needed — you will receive a booking reference to track your appointment.',
    },
  },

  /* Fixed parts */
  {
    id: 'header', fixed: true, settings: true, linked: 'news', label: 'Top bar & menu', help: 'Logo, menu and booking button, on every page. Phone, email and social links come from Site Settings.',
    fields: [
      text('emergency_label', 'Text before the emergency number', 40), image('logo', 'Logo'), plain('name', 'Name'), plain('subname', 'Line under the name'),
      links('links', 'Menu', 12), text('track', 'Tracking link', 60), text('book', 'Booking button', 40), link('book_href', 'Booking button opens'),
    ],
    defaults: {
      emergency_label: 'Emergency 24/7:', logo: '/images/Hope_Clinic_logo.jpg', name: 'HOPE CLINIC', subname: 'KOUMÉ — CMFI',
      links: [L('Home', '/'), L('About', '/about'), L('Services', '/services'), L('Doctors', '/doctors'), L('Staff', '/staff'), L('Blog', '/blog'), L('Network', '/hope-clinics-network'), L('Gallery', '/gallery'), L('Contact', '/contact')],
      track: 'Track my appointment', book: 'Book Appointment', book_href: '/booking',
    },
  },
  {
    id: 'footer', fixed: true, settings: true, label: 'Footer', help: 'Bottom of every page. Address, phones, email and hours come from Site Settings.',
    fields: [
      text('strip_intro', 'Top line: first words', 60), links('strip_links', 'Top line: links', 6), text('strip_text', 'Top line: last words', 120),
      image('logo', 'Logo'), plain('name', 'Name'), plain('subname', 'Line under the name'), area('text', 'Presentation'),
      text('links_title', 'Column 2: title', 60), links('links', 'Column 2: links', 20), text('services_title', 'Column 3: title', 60), links('services', 'Column 3: links', 20),
      text('contact_title', 'Column 4: title', 60), text('hours_title', 'Title of the hours', 60), text('copyright', 'Copyright (after the year)'), text('made_before', 'Line before the heart', 60), text('made_after', 'Line after the heart', 60),
      links('mobile', 'Links on phones', 12),
    ],
    defaults: {
      strip_intro: 'Part of the', strip_links: [L('Mercy Works Department', 'https://www.mercyworks.site'), L('ZTF Foundation', 'https://www.ztffoundation.org')], strip_text: 'CMFI — Christian Missionary Fellowship International',
      logo: '/images/Hope_Clinic_logo.jpg', name: 'HOPE CLINIC KOUMÉ', subname: 'CMFI MERCY WORKS',
      text: 'Healthcare for Everyone — Healing Body, Mind & Spirit. A Christian Healing Ministry in the Heart of Cameroon.',
      links_title: 'Quick Links',
      links: [L('Home', '/'), L('About Us', '/about'), L('Services', '/services'), L('Our Doctors', '/doctors'), L('Our Staff', '/staff'), L('Our Network', '/hope-clinics-network'), L('Gallery', '/gallery'), L('Blog', '/blog'), L('Contact', '/contact'), L('Book Appointment', '/booking'), L('Track My Appointment', '/dashboard'), L('My Appointments', '/my-appointments'), L('📱 Download the App', '/app')],
      services_title: 'Our Services',
      services: [['Emergency Care', 'emergency'], ['Intensive Care Unit', 'icu'], ['Surgical Procedures', 'surgery'], ['Pediatrics', 'pediatrics'], ['Maternity & Midwifery', 'maternity'], ['Cardiology', 'cardiology'], ['Gynecology & Obstetrics', 'gynecology'], ['Laboratory & Diagnostics', 'laboratory'], ['Dental Care', 'dental'], ['Hope Spiritual Clinic', 'spiritual'], ['Hope Mobile Clinic', 'mobile']].map(([label, slug]) => L(label, `/services#${slug}`)),
      contact_title: 'Contact', hours_title: 'Working Hours', copyright: 'Hope Clinic Koumé — CMFI Mercy Works. All rights reserved.', made_before: 'Made with', made_after: 'for Africa',
      mobile: [L('Services', '/services'), L('Doctors', '/doctors'), L('Book a visit', '/booking'), L('Track a booking', '/dashboard'), L('My appointments', '/my-appointments'), L('About us', '/about'), L('News', '/blog'), L('Contact', '/contact')],
    },
  },
  {
    id: 'app_home', fixed: true, label: 'App home screen', help: 'First screen of the installed app. Titles of the buttons follow the app language by themselves.',
    fields: [
      text('welcome', 'Welcome title', 80, 'Empty: the app’s own words.'), area('message', 'Message card', 'Empty: no card. Handy for a short announcement.', 300), link('message_href', 'The message opens (optional)'),
      toggle('campaign', 'Health campaign card'), toggle('tiles', 'Quick access tiles'),
      ...([['doctors', 'Doctors'], ['services', 'Services'], ['emergency', 'Emergency'], ['whatsapp', 'WhatsApp'], ['map', 'Directions'], ['news', 'News'], ['contact', 'Contact'], ['chat', 'Assistant']] as const).map(([k, l]) => toggle(`tile_${k}`, `Tile: ${l}`)),
      toggle('services', 'Row of services'), toggle('emergency', 'Emergency number'),
    ],
    defaults: {
      welcome: '', message: '', message_href: '', campaign: true, tiles: true, services: true, emergency: true,
      tile_doctors: true, tile_services: true, tile_emergency: true, tile_whatsapp: true, tile_map: true, tile_news: true, tile_contact: true, tile_chat: true,
    },
  },
  {
    ...words('app_bar', 'App bars & messages', 'Bottom bar, top bar and menu of the installed app, the invitation to install it and the update message.', APP.en, APP.fr,
      { pick: ['nav', 'back', 'share', 'emergency', 'quick', 'moreTitle', 'myTitle', 'aboutClinic', 'services', 'staff', 'gallery', 'blog', 'network', 'contact', 'privacy', 'install', 'banner', 'bannerBtn', 'later', 'updateReady', 'updateBtn'] }),
    fixed: true,
  },
  { ...words('booking_boxes', 'Booking: notifications & payment boxes', 'The two boxes shown after a booking and on “Track a booking”: notifications for the visit, then Mobile Money (when payments are turned on).', BOXES.en, BOXES.fr), fixed: true },
  {
    id: 'seo', fixed: true, label: 'Google & sharing', help: 'What Google, WhatsApp and Facebook show for the homepage. During a campaign, the campaign is shown instead.',
    fields: [text('title', 'Title', 120), area('description', 'Description', 'About 150 characters.', 300), image('image', 'Picture', 'Best size: 1200 × 630.')],
    defaults: { title: 'Hope Clinic Koumé — Healthcare for Everyone | CMFI Mercy Works', description: 'Quality medical care in Bertoua, Cameroon. Emergency: +237 650 441 422. Hope Clinic Koumé — Healing Body, Mind & Spirit.', image: '' },
  },
];

/** Blocks the admin adds freely between the sections. */
export const BLOCK_KINDS: [string, string, string][] = [
  ['text', 'Text', 'Title, paragraphs and buttons'],
  ['split', 'Photo + text', 'A photo beside a text'],
  ['cards', 'Cards', 'Cards with a photo or icon'],
  ['gallery', 'Photo gallery', 'A grid of photos'],
  ['banner', 'Banner', 'Text over a wide photo'],
  ['video', 'Video', 'YouTube, Vimeo or a video file'],
  ['faq', 'Questions & answers', 'Questions that open on a click'],
];
export const BLOCK_FIELDS: Field[] = [
  { k: 'kind', label: 'Kind of block', type: 'select', options: BLOCK_KINDS.map(([v, l]) => [v, l]) },
  plain('name', 'Name (only for you)'),
  text('eyebrow', 'Small label above the title', 80), text('title', 'Title'), area('text', 'Text', 'Leave an empty line to start a new paragraph.', 6000),
  { ...image('image', 'Photo'), when: ['split', 'banner'] }, { ...focus, when: ['split', 'banner'] }, { ...text('image_alt', 'Description of the photo'), when: ['split'] },
  { k: 'side', label: 'Photo on the', type: 'select', options: [['left', 'Left'], ['right', 'Right']], when: ['split'] },
  { k: 'video', label: 'Video address', type: 'link', hint: 'Paste a YouTube or Vimeo address, or an .mp4 link.', when: ['video'] },
  { k: 'items', label: 'Items', type: 'list', one: 'Item', max: 40, when: ['cards', 'gallery', 'faq'], item: [image('image', 'Photo'), { k: 'icon', label: 'Icon (when there is no photo)', type: 'icon' }, text('title', 'Title / question'), area('text', 'Text / answer', undefined, 2000), link('href', 'Opens (optional)')] },
  { k: 'columns', label: 'Items per row (computers)', type: 'number', min: 1, max: 4, when: ['cards', 'gallery'] },
  buttons(),
  { k: 'theme', label: 'Background', type: 'select', options: [['white', 'White'], ['soft', 'Very light blue'], ['sky', 'Light blue'], ['wash', 'White to rose'], ['blue', 'Bright blue'], ['yellow', 'Yellow']] },
];
export const BLOCK_DEFAULTS: Obj = { kind: 'text', name: '', eyebrow: '', title: 'New block', text: '', image: '', focus: 'center', image_alt: '', side: 'left', video: '', items: [], columns: 3, buttons: [], theme: 'white' };

/* ───────────── Content ───────────── */

export interface LayoutItem { id: string; on: boolean }
export interface HomeContent {
  v: 1;
  /** Order of the sections: built-in ids, and block ids (b-…) */
  layout: LayoutItem[];
  sections: Record<string, Obj>;
  blocks: Record<string, Obj>;
}
export const PAGE_SECTIONS = SECTIONS.filter(s => !s.fixed).map(s => s.id);
export const isBlockId = (id: string) => /^b-[a-z0-9]{4,24}$/.test(id);
export const newId = () => `b-${Math.random().toString(36).slice(2, 10).padEnd(6, '0')}`;
export const MAX_BLOCKS = 40;

const isObj = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Links a visitor may safely follow: site pages, web addresses, phone, email. Never javascript: or data:. */
export function cleanLink(v: unknown): string {
  let s = typeof v === 'string' ? v.trim().slice(0, 600) : '';
  if (/^(www\.|[a-z0-9-]+\.(com|org|net|site|cm|fr)(\/|$))/i.test(s)) s = `https://${s}`;
  if (/^\/(?![/\\])/.test(s) || /^#[\w-]*$/.test(s) || /^https?:\/\/[^\s"'<>]+$/i.test(s) || /^tel:\+?[\d\s().-]+$/i.test(s) || /^mailto:[^\s"'<>]+$/i.test(s)) return s;
  return '';
}
/** Pictures: files of this site or https addresses. */
export function cleanImage(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().slice(0, 1000) : '';
  return /^\/(?![/\\])[^"'<>\\]+$/.test(s) || /^https:\/\/[^\s"'<>\\]+$/i.test(s) ? s : '';
}
const cleanText = (v: unknown, max: number) => String(typeof v === 'number' ? v : typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, max);
export const translatable = (f: Field) => (f.type === 'text' || f.type === 'area') && !f.plain;

/** Check one object against its fields. Missing values take the default; an emptied text stays empty (hidden). */
export function normalizeObj(fields: Field[], raw: unknown, defaults: Obj = {}): Obj {
  const src = isObj(raw) ? raw : {};
  const out: Obj = {};
  for (const f of fields) {
    const has = src[f.k] !== undefined && src[f.k] !== null;
    const v = has ? src[f.k] : defaults[f.k];
    if (f.type === 'text' || f.type === 'area') out[f.k] = cleanText(v, f.max ?? 300);
    else if (f.type === 'image') out[f.k] = cleanImage(v);
    else if (f.type === 'link') out[f.k] = cleanLink(v);
    else if (f.type === 'toggle') out[f.k] = v === undefined ? true : v === true;
    else if (f.type === 'color') out[f.k] = isColor(v) ? v.toUpperCase() : isColor(defaults[f.k]) ? defaults[f.k] : '#1769E0';
    else if (f.type === 'icon') out[f.k] = (ICONS as readonly string[]).includes(String(v)) ? String(v) : '';
    else if (f.type === 'number') { const n = Number(v); const d = Number(defaults[f.k] ?? f.min); out[f.k] = Math.min(f.max, Math.max(f.min, v !== '' && Number.isFinite(n) ? n : d)); }
    else if (f.type === 'select') out[f.k] = f.options.some(o => o[0] === v) ? v : defaults[f.k] ?? f.options[0][0];
    else if (f.type === 'list') out[f.k] = (Array.isArray(v) ? v : Array.isArray(defaults[f.k]) ? defaults[f.k] as unknown[] : []).filter(isObj).slice(0, f.max).map(x => normalizeObj(f.item, x));
  }
  const frRaw = isObj(raw) ? (isObj(src.fr) ? src.fr : {}) : isObj(defaults.fr) ? defaults.fr : {};
  const frOut: Record<string, string> = {};
  for (const f of fields) if (translatable(f)) { const t = cleanText(frRaw[f.k], (f as { max?: number }).max ?? 300); if (t.trim()) frOut[f.k] = t; }
  if (Object.keys(frOut).length) out.fr = frOut;
  return out;
}

/** Any saved or received value → complete, safe content of a page. */
export function normalizePage(defs: SectionDef[], raw: unknown): HomeContent {
  const order = defs.filter(s => !s.fixed).map(s => s.id);
  const src = isObj(raw) ? raw : {};
  const secs = isObj(src.sections) ? src.sections : {};
  const sections: Record<string, Obj> = {};
  for (const d of defs) sections[d.id] = normalizeObj(d.fields, secs[d.id], d.defaults);
  const blocks: Record<string, Obj> = {};
  if (isObj(src.blocks)) for (const [id, b] of Object.entries(src.blocks).slice(0, MAX_BLOCKS)) if (isBlockId(id) && isObj(b)) blocks[id] = normalizeObj(BLOCK_FIELDS, b, BLOCK_DEFAULTS);

  const seen = new Set<string>(); const layout: LayoutItem[] = [];
  for (const it of Array.isArray(src.layout) ? src.layout : []) {
    if (!isObj(it) || typeof it.id !== 'string' || seen.has(it.id) || !(order.includes(it.id) || blocks[it.id])) continue;
    seen.add(it.id); layout.push({ id: it.id, on: it.on !== false });
  }
  // A section added to the site later takes its usual place; a block missing from the order goes last, hidden
  order.forEach((id, i) => {
    if (seen.has(id)) return;
    const before = order.slice(0, i).reverse().find(x => layout.some(l => l.id === x));
    layout.splice(before ? layout.findIndex(l => l.id === before) + 1 : 0, 0, { id, on: true });
  });
  for (const id of Object.keys(blocks)) if (!seen.has(id)) layout.push({ id, on: false });
  return { v: 1, layout, sections, blocks };
}
export const normalizeHome = (raw: unknown): HomeContent => normalizePage(SECTIONS, raw);

/** Settings as stored → homepage content (with the older settings while `home_page` does not exist yet). */
export function resolveHome(map: Record<string, unknown> | null | undefined): HomeContent {
  if (isObj(map?.home_page)) return normalizeHome(map.home_page);
  const sections: Record<string, Obj> = {};
  const hero: Obj = {};
  const h = map?.home_hero;
  if (isObj(h)) {
    for (const k of ['badge', 'title', 'subtitle']) if (typeof h[k] === 'string' && h[k]) hero[k] = h[k];
    if (h.cta1 || h.cta2) hero.buttons = [{ label: h.cta1 || 'Book Appointment', href: '/booking', style: 'primary' }, { label: h.cta2 || 'View Our Services', href: '/services', style: 'secondary' }];
  }
  if (Array.isArray(map?.home_hero_images)) {
    const imgs = map.home_hero_images.filter(isObj).filter(x => x.url).sort((a, b) => Number(a.order_index) - Number(b.order_index));
    if (imgs.some(x => x.is_active)) hero.images = imgs.map(x => ({ url: x.url, focus: 'center', on: Boolean(x.is_active) }));
  }
  if (Object.keys(hero).length) sections.hero = hero;
  if (Array.isArray(map?.home_stats) && map.home_stats.length) sections.stats = { items: map.home_stats.filter(isObj).map(x => ({ value: x.value, label: x.label })) };
  return normalizeHome({ sections });
}

/**
 * The older settings, rebuilt from the new content. They are saved with every publish because the
 * database sends live updates to visitors only for these keys; open pages then reload everything.
 */
export function legacySettings(c: HomeContent): { key: string; value: unknown }[] {
  const h = c.sections.hero; const b = (h.buttons as Obj[]) ?? [];
  return [
    { key: 'home_hero', value: { badge: h.badge, title: h.title, subtitle: h.subtitle, cta1: b[0]?.label ?? '', cta2: b[1]?.label ?? '' } },
    { key: 'home_hero_images', value: (h.images as Obj[]).map((x, i) => ({ id: String(i + 1), url: x.url, is_active: x.on, order_index: i })) },
    { key: 'home_stats', value: (c.sections.stats.items as Obj[]).map((x, i) => ({ key: `s${i + 1}`, value: x.value, label: x.label })) },
  ];
}

/* ───────────── Reading values in the components ───────────── */

/** "68,791+" → counts up; "24/7" or "A+" → shown as written. */
export function parseFigure(v: string): { before: string; n: number; after: string } | null {
  const m = /^([^\d]*)(\d[\d,.   ]*)([^\d]*)$/.exec(v.trim());
  if (!m) return null;
  const digits = m[2].trim();
  if (/[.,]\d{1,2}$/.test(digits)) return null; // 4.8 or 99,9: not a whole number
  const n = Number(digits.replace(/\D/g, ''));
  return Number.isSafeInteger(n) ? { before: m[1], n, after: (/\s$/.test(m[2]) ? ' ' : '') + m[3] } : null;
}

/** YouTube / Vimeo address → privacy-friendly player address; .mp4/.webm → the file; otherwise null. */
export function videoEmbed(url: string): { kind: 'frame' | 'file'; src: string } | null {
  const yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  if (yt) return { kind: 'frame', src: `https://www.youtube-nocookie.com/embed/${yt[1]}` };
  const vi = /vimeo\.com\/(?:video\/)?(\d{6,12})/.exec(url);
  if (vi) return { kind: 'frame', src: `https://player.vimeo.com/video/${vi[1]}` };
  return /^(https:\/\/|\/)[^\s"'<>]+\.(mp4|webm)(\?.*)?$/i.test(url) ? { kind: 'file', src: url } : null;
}

/** Plain words of the homepage for the assistant's knowledge (shown sections only). */
export function homeSummary(c: HomeContent): string[] {
  const out: string[] = [];
  const on = new Set(c.layout.filter(l => l.on).map(l => l.id));
  const figures = (c.sections.stats.items as Obj[]).map(x => `${flat(x, 'value')} ${flat(x, 'label')}`);
  if (on.has('stats') && figures.length) out.push(`Homepage figures: ${figures.join('; ')}.`);
  if (on.has('welcome')) out.push(`Homepage welcome: ${flat(c.sections.welcome, 'text')}`);
  return [...out, ...blockSummary(c)];
}
const flat = (o: Obj | undefined, k: string) => String(o?.[k] ?? '').replace(/\s+/g, ' ').trim();
/** Texts of the blocks added to a page (shown ones only). */
export function blockSummary(c: HomeContent): string[] {
  const out: string[] = [];
  for (const l of c.layout) {
    const b = c.blocks[l.id];
    if (!l.on || !b) continue;
    const items = (b.items as Obj[]).map(i => [flat(i, 'title'), flat(i, 'text')].filter(Boolean).join(': ')).filter(Boolean);
    const line = [flat(b, 'title'), flat(b, 'text'), ...items].filter(Boolean).join(' — ');
    if (line) out.push(`Website information: ${line.slice(0, 1500)}`);
  }
  return out;
}
