/**
 * Services, Doctors, Staff, Gallery, Network, Contact and Blog pages as data (see home-content.ts and pages.ts).
 * The lists themselves (departments, doctors…) stay in their own tables and are edited inside the same forms.
 * No `@/` imports: the unit tests load this file directly with Node.
 */
import { area, banner, buttons, color, image, plain, seo, text, toggle, type Field, type Obj, type SectionDef } from './home-content.ts';

const COUNT = 'Write {count} where the number should appear.';
const emojiCards = (label: string, one: string): Field => ({ k: 'items', label, type: 'list', one, max: 12, item: [plain('emoji', 'Symbol', 'One emoji, for example ❤️'), text('title', 'Title', 100), area('text', 'Text')] });
const figures: Field = { k: 'items', label: 'Figures', type: 'list', one: 'Figure', max: 12, item: [plain('value', 'Number'), text('label', 'Label', 80)] };
const figure = ([value, label]: string[]) => ({ value, label });
const btn = (label: string, href: string, style = 'primary') => ({ label, href, style });

export const SERVICES: SectionDef[] = [
  banner('services', { kicker: 'Comprehensive Healthcare', title: 'Our Medical Services', text: 'Comprehensive Healthcare for Body, Mind & Spirit', image: '/images/site/page-services.webp', crumb: 'Services' }),
  {
    id: 'services_stats', label: 'Figures', help: 'Line of figures under the banner (website only).', fields: [figures],
    defaults: { items: [['15', 'Departments'], ['1,135', 'Surgeries (10 yrs)'], ['39,757', 'Lab Tests (10 yrs)'], ['1,576', 'Births (10 yrs)'], ['24/7', 'Emergency Care']].map(figure) },
  },
  {
    id: 'services_list', label: 'Departments', linked: 'departments', help: 'All your active departments, with a booking button.',
    fields: [text('title', 'Title', 160, COUNT), area('text', 'Introduction'), text('book', 'Button on each card', 40)],
    defaults: { title: 'All {count} Departments', text: 'Every department staffed by dedicated specialists', book: 'Book This Service' },
  },
  {
    id: 'services_pillars', label: 'Beyond medical care', help: 'Spiritual, holistic and mobile clinics (website only).', fields: [text('title', 'Title'), emojiCards('Cards', 'Card')],
    defaults: {
      title: 'Beyond Medical Care — Hope Clinic\'s Unique Pillars',
      items: [
        { emoji: '✝️', title: 'Hope Spiritual Clinic', text: 'Prayer, pastoral care, and spiritual healing alongside medical treatment. Healing the whole person — body, soul, and spirit.' },
        { emoji: '🌿', title: 'Hope Holistic Clinic', text: 'Marital counselling, career guidance, family therapy, and complete wholistic wellbeing — because health is more than the physical.' },
        { emoji: '🚐', title: 'Hope Mobile Clinic', text: '23 campaigns, 15,726 patients reached. Field outreach brings healthcare to the most remote villages and underserved communities.' },
      ],
    },
  },
  { id: 'services_hours', label: 'Working hours', linked: 'hours', help: 'Opening times of the clinic.', fields: [text('title', 'Title')], defaults: { title: 'Working Hours' } },
  {
    id: 'services_cta', label: 'Book now', help: 'Last call to book (website only).',
    fields: [text('title', 'Title'), area('text', 'Text'), buttons(3), toggle('show_call', 'Show the call button'), text('call', 'Word before the number', 30)],
    defaults: { title: 'Need Medical Care?', text: 'Our dedicated team is ready to help you today.', buttons: [btn('Book Appointment', '/booking', 'blue')], show_call: true, call: 'Call' },
  },
  seo('services', 'Medical Services — Hope Clinic Koumé, Bertoua', 'All departments of Hope Clinic Koumé in Bertoua, Cameroon: emergency, surgery, maternity, pediatrics, laboratory, dental care and more. Book online.'),
];

export const DOCTORS: SectionDef[] = [
  banner('doctors', { kicker: 'Expert Medical Team', title: 'Our Dedicated Doctors', text: 'Expert physicians committed to healing every soul', image: '/images/site/page-doctors.webp', crumb: 'Doctors' }),
  {
    id: 'doctors_list', label: 'Doctors', linked: 'doctors', help: 'All your active doctors.',
    fields: [text('title', 'Title'), area('text', 'Introduction', COUNT), toggle('stars', 'Show the stars on the photos'), text('profile', 'First button on each card', 30), text('book', 'Second button on each card', 30)],
    defaults: { title: 'Meet Our Specialists', text: 'Our team of {count} specialist physicians — dedicated to your health', stars: true, profile: 'View Profile', book: 'Book Now' },
  },
  {
    id: 'doctors_cta', label: 'Book now', help: 'Last call to book (website only).', fields: [text('title', 'Title'), area('text', 'Text'), buttons(3)],
    defaults: { title: 'Ready to See a Specialist?', text: 'Book online or call our emergency line 24/7.', buttons: [btn('Book an Appointment', '/booking')] },
  },
  seo('doctors', 'Our Doctors | Hope Clinic Koumé — CMFI Healthcare', 'Meet the dedicated specialist doctors at Hope Clinic Koumé — expert medical professionals committed to your wellbeing.'),
];

export const STAFF_GROUPS = [['TOP_ADMINISTRATION', 'Administration'], ['RESIDENT_DOCTORS', 'Resident doctors'], ['MAIN_NURSES', 'Main nurses'], ['MIDWIVES', 'Midwives'], ['AIDING_NURSES', 'Aiding nurses'], ['SUPPORT_STAFF', 'Support staff']] as [string, string][];
export const STAFF: SectionDef[] = [
  banner('staff', { kicker: 'Our People', title: 'Our Staff', text: '87 dedicated healthcare professionals serving with compassion', image: '/images/site/page-staff.webp', crumb: 'Staff' }),
  {
    id: 'staff_stats', label: 'Staff numbers', help: 'Line of numbers under the banner. The number of each group is in “Team”.', fields: [plain('total', 'Total number'), text('label', 'Word after the total', 60)],
    defaults: { total: '87', label: 'Total Staff' },
  },
  {
    id: 'staff_team', label: 'Team', linked: 'staff', help: 'One tab per group, with the people of that group.',
    fields: [{
      k: 'groups', label: 'Groups (tabs)', type: 'list', one: 'Group', max: 6, item: [
        { k: 'group', label: 'People shown', type: 'select', options: STAFF_GROUPS }, plain('emoji', 'Symbol', 'One emoji'), text('label', 'Name', 60), plain('second', 'Second name, under the title', 'For example the French name'),
        { k: 'total', label: 'Number of people', type: 'number', min: 0, max: 5000 },
      ],
    }],
    defaults: {
      groups: ([['TOP_ADMINISTRATION', '👑', 'Administration', 'Direction', 5], ['RESIDENT_DOCTORS', '⚕️', 'Resident Doctors', 'Médecins Résidents', 8], ['MAIN_NURSES', '🩺', 'Main Nurses', 'Infirmières Principales', 12], ['MIDWIVES', '🤱', 'Midwives', 'Sages-Femmes', 6], ['AIDING_NURSES', '💉', 'Aiding Nurses', 'Infirmiers Auxiliaires', 15], ['SUPPORT_STAFF', '🏥', 'Support Staff', 'Personnel de Soutien', 41]] as [string, string, string, string, number][])
        .map(([group, emoji, label, second, total]) => ({ group, emoji, label, second, total })),
    },
  },
  {
    id: 'staff_cta', label: 'Join the team', help: 'Invitation for health professionals.', fields: [text('title', 'Title'), area('text', 'Text'), buttons(3)],
    defaults: { title: 'Join Our Healing Team', text: 'Are you a healthcare professional passionate about serving humanity? Hope Clinic Koumé welcomes dedicated individuals to join our 87-strong team.', buttons: [btn('Get in Touch', '/contact')] },
  },
  seo('staff', 'Our Staff — Hope Clinic Koumé, Bertoua', 'The administration, doctors, nurses, midwives and support staff of Hope Clinic Koumé in Bertoua, Cameroon.'),
];

export const GALLERY_GROUPS = [['facility', 'Facilities'], ['medical-team', 'Team'], ['campaigns', 'Campaigns'], ['equipment', 'Equipment'], ['construction', 'Construction'], ['community', 'Community']] as [string, string][];
export const GALLERY: SectionDef[] = [
  banner('gallery', { kicker: '10 Years in Pictures', title: 'Gallery & Media', text: 'Moments from our healing ministry in Koumé-Bertoua', image: '/images/site/page-gallery.webp', crumb: 'Gallery' }),
  {
    id: 'gallery_list', label: 'Photos and videos', linked: 'gallery', help: 'All the visible photos and videos, with one filter per category.',
    fields: [text('all', 'First filter', 40), { k: 'groups', label: 'Filters', type: 'list', one: 'Filter', max: 6, hint: 'A filter appears only when it has photos.', item: [{ k: 'group', label: 'Category', type: 'select', options: GALLERY_GROUPS }, text('label', 'Name', 60)] }, text('photos', 'Word for photos', 30), text('videos', 'Word for videos', 30)],
    defaults: { all: 'All', groups: [['facility', 'Our Facilities'], ['medical-team', 'Medical Team'], ['campaigns', 'Health Campaigns'], ['equipment', 'Medical Equipment'], ['construction', 'Growth & Buildings'], ['community', 'Community']].map(([group, label]) => ({ group, label })), photos: 'Photos', videos: 'Videos' },
  },
  seo('gallery', 'Gallery — Hope Clinic Koumé in pictures', 'Photos and videos of Hope Clinic Koumé: facilities, medical team, equipment and health campaigns in Bertoua, Cameroon.'),
];

/** Colours of the map. The first four are the original ones; the code is what each clinic stores in “status”. */
export const NETWORK_KEYS: Obj[] = ([['ACTIVE', 'Active', '#15803D'], ['PLANNED', 'Planned', '#1D4ED8'], ['IN_CONSTRUCTION', 'In Construction', '#B45309'], ['HISTORICAL', 'Historical', '#4B5563'], ['OUTREACH', 'Occasional / Outreach', '#7C3AED']] as const)
  .map(([status, label, c]) => ({ status, label, color: c, fr: { label: ({ ACTIVE: 'Actif', PLANNED: 'Prévu', IN_CONSTRUCTION: 'En construction', HISTORICAL: 'Historique', OUTREACH: 'Occasionnel / Itinérant' } as Record<string, string>)[status] } }));
/** The keys and regions of the saved Network page, as choices for a clinic. */
export function networkChoices(sections: Record<string, Obj> | undefined): { status: [string, string][]; region: [string, string][] } {
  const pick = (id: string, k: string, code: string, name: string) => {
    const l = sections?.[id]?.[k];
    return (Array.isArray(l) ? (l as Obj[]) : []).map(x => [String(x[code] ?? ''), String(x[name] || x[code] || '')] as [string, string]).filter(([c]) => c);
  };
  const status = pick('network_map', 'keys', 'status', 'label'); const region = pick('network_list', 'regions', 'region', 'title');
  return { status: status.length ? status : NETWORK_KEYS.map(k => [String(k.status), String(k.label)]), region: region.length ? region : REGIONS };
}
export const REGIONS = [['East Cameroon', 'East Region of Cameroon'], ['Cameroon', 'Rest of Cameroon'], ['Africa', 'Africa'], ['World', 'The world']] as [string, string][];
export const NETWORK: SectionDef[] = [
  {
    ...banner('network', {}), help: 'Title, photo and counters. The numbers of clinics and countries are counted from your list.',
    fields: [text('kicker', 'Badge', 80), text('title', 'Title'), text('text', 'Subtitle'), image('image', 'Background photo'), text('active', 'Under the number of active clinics', 60), plain('patients', 'Number of patients'), text('patients_label', 'Under the number of patients', 60), text('countries', 'Under the number of countries', 60), text('planned', 'Under the number of planned clinics', 60)],
    defaults: { kicker: 'Global Healing Ministry', title: 'The Global Hope Clinic Network', text: 'Functional Clinics | 30,726+ Patients | 10+ Countries | 1 Mission', image: '/images/site/page-network.webp', active: 'Active Clinics', patients: '30,726+', patients_label: 'Patients (Latest Yr)', countries: 'Countries', planned: 'Planned / Building' },
  },
  {
    id: 'network_map', label: 'World map and colours', help: 'Map of all the clinics. Each key gives a colour and a name to the clinics of one status; add one for a new kind of place.',
    fields: [
      text('title', 'Title'), toggle('legend', 'Show the meaning of the colours'),
      { k: 'keys', label: 'Keys (colours)', type: 'list', one: 'Key', max: 16, hint: 'A clinic takes the colour of the key chosen in its “Status”.', item: [text('label', 'Name', 60), color('color', 'Colour'), plain('status', 'Code', 'Saved on each clinic, for example OUTREACH. Change it only if no clinic uses it.')] },
      { k: 'height', label: 'Height of the map on computers (pixels)', type: 'number', min: 280, max: 900 },
      text('est', 'Before the year founded', 30), text('hq', 'Label of the headquarters', 40),
    ],
    defaults: { title: 'Interactive World Map', legend: true, keys: NETWORK_KEYS, height: 500, est: 'Est.', hq: 'Headquarters' },
  },
  {
    id: 'network_list', label: 'Clinics by region', linked: 'network', help: 'Your clinics, region by region. A region without clinics is not shown.',
    fields: [{ k: 'regions', label: 'Regions', type: 'list', one: 'Region', max: 16, hint: 'The clinics of a region are those whose “Region” has this code.', item: [plain('region', 'Code', 'Saved on each clinic, for example Africa.'), plain('emoji', 'Symbol', 'One emoji'), text('title', 'Title'), text('text', 'Text')] }, text('one', 'Word after 1', 30), text('many', 'Word after 2 or more', 30)],
    defaults: {
      regions: [['East Cameroon', '🇨🇲', 'East Region of Cameroon', 'The birthplace and HQ of the Hope Clinic network'], ['Cameroon', '🇨🇲', 'Rest of Cameroon', "Expanding healthcare across Cameroon's major cities"], ['Africa', '🌍', 'Africa', 'A continent-wide healing ministry'], ['World', '🌏', 'The World', 'Reaching beyond Africa to the nations']].map(([region, emoji, title, t]) => ({ region, emoji, title, text: t })), one: 'location', many: 'locations',
    },
  },
  {
    id: 'network_cta', label: 'Start a clinic', help: 'Invitation to open a Hope Clinic.', fields: [text('title', 'Title'), area('text', 'Text'), buttons(3)],
    defaults: { title: 'Start a Hope Clinic in Your City', text: 'Do you feel called to bring Hope Clinic to your community? Connect with the Mercy Works Department to explore partnership and establish a new clinic.', buttons: [btn('Contact Mercy Works', 'https://www.mercyworks.site'), btn('ZTF Foundation', 'https://www.ztffoundation.org', 'secondary')] },
  },
  seo('network', 'The Hope Clinics Network — Cameroon, Africa and the world', 'Hope Clinics of CMFI Mercy Works in Cameroon, across Africa and beyond: active and planned clinics on an interactive map.'),
];

export const CONTACT: SectionDef[] = [
  banner('contact', { kicker: 'Get In Touch', title: 'Contact Us', text: "We're here to help — reach out anytime", image: '/images/site/page-contact.webp', crumb: 'Contact' }),
  { id: 'contact_emergency', label: 'Emergency line', settings: true, help: 'Red line with the emergency number.', fields: [text('text', 'Text before the number', 80)], defaults: { text: 'Emergency Line (24/7):' } },
  {
    id: 'contact_main', label: 'Contact details and form', linked: 'hours', settings: true, help: 'Your contact details beside the message form. Phones, email and address themselves are in Site Settings.',
    fields: [
      text('title', 'Title of the details'), text('address', 'Address: title', 60), text('directions', 'Address: link', 60), text('phones', 'Phones: title', 60), text('whatsapp', 'WhatsApp button', 60), text('email', 'Email: title', 60), text('email_note', 'Email: note'),
      text('hours', 'Hours: title', 60), text('follow', 'Social networks: title', 60), text('legal', 'Registration: title', 80), area('legal_text', 'Registration: text', 'One line per document. Empty: not shown.'),
      text('form_title', 'Form: title'), text('form_text', 'Form: text'), text('links_title', 'Links under the form: title'),
      { k: 'links', label: 'Links under the form', type: 'list', one: 'Link', max: 12, item: [text('label', 'Text', 60), { k: 'href', label: 'Opens', type: 'link' }] }, toggle('social', 'Also show Facebook and WhatsApp there'),
    ],
    defaults: {
      title: 'Find Us', address: 'Address', directions: 'Get Directions', phones: 'Phone Numbers', whatsapp: 'Chat on WhatsApp', email: 'Email', email_note: 'We respond within 24 hours', hours: 'Working Hours', follow: 'Follow Us', legal: 'Legal Registration',
      legal_text: 'Arrêté de création: №3288/A/MINSANTE/SG/DOSTS/SDOS/SFSP du 28 Oct 2018\nArrêté d\'ouverture: №3136/A/MINSANTE/SG/DOSTS/SDOS/SFSP du 17 Août 2020\nFondation ZTF: Déclaration n°452/ADR/JO6/APPA, Avril 21, 2010, Yaoundé',
      form_title: 'Send a Message', form_text: 'We typically respond within 24 hours', links_title: 'Our Partners & Affiliations',
      links: [{ label: '🌍 Mercy Works', href: 'https://www.mercyworks.site' }, { label: '📖 ZTF Foundation', href: 'https://www.ztffoundation.org' }], social: true,
    },
  },
  { id: 'contact_map', label: 'Map', settings: true, help: 'Map of the clinic. Its position is in Site Settings.', fields: [text('title', 'Title'), text('text', 'Text under the map'), text('open', 'Link under the map', 60)], defaults: { title: 'Find Us on the Map', text: 'Quartier Koumé-Bonis, Bertoua, East Region, Cameroon', open: 'Open in Google Maps ↗' } },
  seo('contact', 'Contact Hope Clinic Koumé — Bertoua, Cameroon', 'Phone, WhatsApp, email, address, map and opening hours of Hope Clinic Koumé in Bertoua, Cameroon. Emergency 24/7.'),
];

/** Categories an article can have (the same list as in Admin → Blog). */
export const BLOG_CATEGORIES = ['Events & Campaigns', 'Health Awareness', 'Clinic News', 'Medical Achievements', 'Partnerships'].map(c => [c, c]) as [string, string][];
export const BLOG: SectionDef[] = [
  banner('blog', { kicker: 'Stay Informed', title: 'News & Articles', text: 'Health tips, clinic news and community stories from Hope Clinic Koumé', image: '/images/site/page-blog.webp', crumb: 'Blog' }),
  {
    id: 'blog_list', label: 'Articles', linked: 'blog', help: 'All your published articles, the newest first, with a search box and one filter per category.',
    fields: [
      toggle('featured', 'Show the first article large, at the top', 'The article marked “Featured” in Admin → Blog, otherwise the newest.'), text('featured_label', 'Label on the large article', 40),
      text('search', 'Text in the search box', 60), text('all', 'First filter', 40),
      { k: 'groups', label: 'Filters', type: 'list', one: 'Filter', max: 8, hint: 'The name is also shown on the photo of each article of that category.', item: [{ k: 'category', label: 'Category', type: 'select', options: BLOG_CATEGORIES }, text('label', 'Name', 60)] },
      text('minutes', 'After the reading time', 30, 'For example “min read”.'), text('read', 'Link on each card', 30), text('empty', 'When nothing is found'),
    ],
    defaults: {
      featured: true, featured_label: '⭐ Featured', search: 'Search articles...', all: 'All',
      groups: BLOG_CATEGORIES.map(([category]) => ({ category, label: category })), minutes: 'min read', read: 'Read', empty: 'No articles found matching your search.',
    },
  },
  {
    id: 'blog_newsletter', label: 'Newsletter', help: 'Form to receive the news by email.', fields: [text('title', 'Title'), area('text', 'Text')],
    defaults: { title: 'Stay Updated', text: 'Subscribe to receive health tips and news from Hope Clinic Koumé' },
  },
  seo('blog', 'News & Articles — Hope Clinic Koumé, Bertoua', 'Health tips, clinic news, campaigns and community stories from Hope Clinic Koumé in Bertoua, Cameroon.'),
];
