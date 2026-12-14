/**
 * The About page as data, on the same model as the homepage (see home-content.ts).
 * Saved in `site_settings.about_page`; until its first publication the older `home_about_page` is used.
 * No `@/` imports: the unit tests load this file directly with Node.
 */
import { area, buttons, focus, image, link, normalizePage, plain, text, toggle, type Field, type HomeContent, type Obj, type SectionDef } from './home-content.ts';

const emoji = plain('emoji', 'Symbol', 'One emoji, for example ❤️');
const cards = (label: string, one: string): Field => ({ k: 'items', label, type: 'list', one, max: 24, item: [emoji, text('title', 'Title', 100), area('text', 'Text')] });
const card = ([e, title, t]: string[]) => ({ emoji: e, title, text: t });
const head = [text('eyebrow', 'Small label above the title', 80), text('title', 'Title')];

const INTRO = 'At Hope Clinic, we are dedicated to providing quality medical care in a modern and innovative setting. From our modern facilities to our expert medical staff, we strive to offer our patients the highest quality of care and a comfortable healing environment.';
const STORY = 'Hope Clinic Koumé was established in 2015 in Koumé-Bonis, Bertoua, under the Mercy Works Department of CMFI. Over 10 years, it has grown from a 7-day campaign into a 4-pavilion modern medical facility staffed by 87 dedicated professionals.';

export const ABOUT_SECTIONS: SectionDef[] = [
  {
    id: 'about_hero', label: 'Top banner', help: 'Title of the page over a photo.',
    fields: [text('kicker', 'Badge', 80), text('title', 'Title'), text('text', 'Subtitle'), image('image', 'Background photo'), focus],
    defaults: { kicker: 'CMFI Mercy Works', title: 'About Hope Clinic Koumé', text: '10 Years of Healing, Hope & Excellence in the Heart of Cameroon', image: '/images/site/page-about.webp', focus: 'center' },
  },
  {
    id: 'about_story', label: 'Our story', help: 'Presentation, values and photo. The assistant also uses this text.',
    fields: [
      ...head, text('tagline', 'Tagline'), area('text', 'Text', 'Leave an empty line to start a new paragraph.', 6000),
      { k: 'values', label: 'Values', type: 'list', one: 'Value', max: 16, item: [text('text', 'Value', 60)] },
      image('image', 'Photo'), focus, text('image_alt', 'Description of the photo (for blind visitors and Google)'),
      text('card_title', 'Card on the photo: title', 40), text('card_text', 'Card on the photo: text', 60),
    ],
    defaults: {
      eyebrow: 'Our Story', title: 'Welcome to Hope Clinic Koumé', tagline: 'Quality Medical Care for Optimal Health', text: `${INTRO}\n\n${STORY}`,
      values: ['Compassion', 'Excellence', 'Integrity', 'Innovation', 'Community', 'Faith'].map(t => ({ text: t })),
      image: '/images/site/about-story.webp', focus: 'center', image_alt: 'Hope Clinic Koumé', card_title: 'Est. 2015', card_text: 'Koumé-Bonis, Bertoua',
    },
  },
  {
    id: 'about_quote', label: 'Quote', help: 'Words of the head of Mercy Works.',
    fields: [area('quote', 'Quote'), image('image', 'Photo of the author'), plain('author', 'Name'), text('role', 'Role')],
    defaults: {
      quote: 'We thank the Lord for allowing us to show His compassion to many who come to Mercy Works to solve one problem or another during Phase 2 of our work. By His grace we have committed ourselves to do more in Phase 3 of our work. Help us Lord Jesus Christ, Amen.',
      image: '/images/doctors/victor-andoseh.webp', author: 'Dr. Victor ANDOSEH', role: 'Head of Department, Mercy Works — CMFI/CMCI',
    },
  },
  {
    id: 'about_stats', label: 'Figures', help: 'Figures of this page. The homepage has its own list, in Homepage → Figures.',
    fields: [text('kicker', 'Badge', 80), text('title', 'Title'), { k: 'items', label: 'Figures', type: 'list', one: 'Figure', max: 20, item: [plain('value', 'Number'), text('label', 'Label', 80)] }],
    defaults: {
      kicker: 'Our Impact', title: '10 Years in Numbers',
      items: [['68,791', 'Total Patients (10 yrs)'], ['39,757', 'Laboratory Tests'], ['1,135', 'Surgeries Performed'], ['1,576', 'Births / Deliveries'], ['87', 'Current Staff'], ['15,726', 'Campaign Patients'], ['713', 'Campaign Surgeries'], ['248', 'Campaign Deliveries'], ['23', 'Health Campaigns'], ['~200', 'Campaign Volunteers']].map(([value, label]) => ({ value, label })),
    },
  },
  {
    id: 'about_vision', label: 'Vision', help: 'Vision, cards and a closing quote.',
    fields: [...head, area('text', 'Vision'), cards('Cards', 'Card'), area('quote', 'Quote under the cards')],
    defaults: {
      eyebrow: 'Scripture: Matthew 25:31-36', title: 'Our Vision', text: 'To manifest the Kingdom of God by demonstrating His love and healing every person — body, mind and spirit — across Africa and the world.',
      items: [
        ['✝️', 'Manifest the Kingdom of God', 'Show God\'s love and compassion to every person in need — healing as a Kingdom act.'],
        ['❤️', 'Demonstrate God\'s Love', 'Benevolent, sacrificial love for everyone regardless of background or means.'],
        ['🌍', 'Reach Every Person', 'See Jesus reaching out to every hungry, sick, and suffering person in our community.'],
        ['🏥', 'Transform Communities', 'Bring healing and hope to communities across Africa through sustained medical presence.'],
      ].map(card),
      quote: 'Over the years, Hope Clinic has touched the lives of countless individuals and families, providing life-saving medical care, innovative treatments, and compassionate support. From remote villages to bustling cities, our reach extends far and wide, bringing hope and healing to communities across Africa.',
    },
  },
  {
    id: 'about_mission', label: 'Mission', help: 'Mission, cards and the words of the director.',
    fields: [...head, area('text', 'Mission'), cards('Cards', 'Card'), area('quote', 'Quote under the cards'), text('author', 'Author of the quote', 100)],
    defaults: {
      eyebrow: 'What Drives Us', title: 'Our Mission', text: "To provide quality medical care in a modern and innovative setting, showing God's love to every person in need.",
      items: [
        ['📖', 'Disciple Growth', 'Ensure that every believer in our ministry grows in compassion and mercy according to the second greatest commandment: "Love your neighbour as yourself."'],
        ['🏛️', 'Church as Embassy', 'Ensure each local church in our ministry acts as an embassy of the Kingdom of God in its locality, actively assisting those in need.'],
        ['👑', 'Image of God', 'Show loyalty to the image of God and deal with Jesus in the various needs of mankind — physical, spiritual, emotional, and social.'],
      ].map(card),
      quote: 'At Hope Clinic, our commitment to excellence is at the heart of everything we do. We believe every life is precious and deserving of the highest quality of care, regardless of background or circumstance.',
      author: '— Dr. Ginette Bekolo, Director',
    },
  },
  {
    id: 'about_structure', label: 'Organisation', help: 'From CMFI down to the branches of Hope Clinic.',
    fields: [
      text('kicker', 'Badge', 80), text('title', 'Title'), text('root', 'First level: name', 100), text('root_text', 'First level: text', 200), text('parent', 'Second level: name', 100), text('parent_text', 'Second level: text', 200),
      { k: 'branches', label: 'Third level', type: 'list', one: 'Branch', max: 9, item: [text('title', 'Name', 100), area('text', 'Text'), toggle('highlight', 'Highlighted in yellow')] },
      text('sub_title', 'Title above the last level', 100), cards('Last level', 'Branch'),
    ],
    defaults: {
      kicker: 'Our Structure', title: 'Organisational Structure', root: 'CMFI / CMCI', root_text: 'Christian Missionary Fellowship International / Communauté Missionnaire Chrétienne Internationale',
      parent: 'MERCY WORKS DEPARTMENT', parent_text: 'Manifesting the Kingdom of God through compassionate service',
      branches: [
        { title: 'LOVE HOMES', text: 'Helping orphans and vulnerable people manifest the Kingdom of God', highlight: false },
        { title: 'HOPE CLINIC ★', text: 'Manifesting God\'s Kingdom to the sick — physical, mental and spiritual', highlight: true },
        { title: 'MADES', text: 'House of Hope — Prison ministry, manifesting God\'s Kingdom to prisoners', highlight: false },
      ],
      sub_title: 'Sub-branches of Hope Clinic',
      items: [
        ['🏥', 'Hope Medical Clinic', 'Quality medical and social care for the physically and mentally afflicted.'],
        ['✝️', 'Hope Spiritual Clinic', 'Prayer, faith healing, deliverance from addictions, character transformation.'],
        ['🌿', 'Hope Holistic Clinic', 'Marital counselling, career guidance, business consultancy, life coaching.'],
        ['🚐', 'Hope Mobile Clinic', 'Field trips and outreach campaigns bringing care to remote communities.'],
      ].map(card),
    },
  },
  {
    id: 'about_history', label: 'History', help: 'Timeline, from the first clinic to today.',
    fields: [...head, { k: 'items', label: 'Dates', type: 'list', one: 'Date', max: 60, item: [plain('value', 'Year'), text('title', 'Title'), area('text', 'Text'), toggle('key', 'Major date (highlighted)')] }],
    defaults: {
      eyebrow: 'Since 1999', title: 'Our History',
      items: ([
        ['1999', 'The First Hope Clinic', 'Hope Clinic Abong-Mbang is founded by Brother Isaac & Bola NGWAN — the very first seed of the global Hope Clinic vision.', false],
        ['2015', 'Hope Clinic Koumé Launches ★', '7-day inaugural health campaign in July. Medical staff from 5 nations participate. ~100 patients treated. First building (B1) begins construction. The first medical equipment container arrives — a miraculous gift from FESIDEV.', true],
        ['2016', 'Growth & First Building Complete', 'Building 1 (B1) completed and operational. Staff grows to 15 people. Second building (B2) begins construction. The clinic begins serving the Koumé-Bonis community in earnest.', false],
        ['2017', 'Major Equipment Upgrade', 'Two containers arrive simultaneously with electric beds, orthopaedic mattresses, ultrasound and radiology machines, and cutting-edge laboratory equipment. Laboratory technical capacity greatly enhanced.', false],
        ['2018', 'Medical Milestones — First Pacemaker', 'First pacemaker successfully implanted — a landmark achievement for a regional clinic. Building 3 (B3) begins construction. Two buildings now operational with ~40 staff.', true],
        ['2019', 'Network Expands', 'Hope Clinic Uganda and Hope Clinic Douala open. The Hope Clinic network grows beyond Cameroon. B3 continues construction.', false],
        ['2020', 'Second Pacemaker & Neurosurgery', 'Second pacemaker successfully implanted. Spinal neurosurgery (first of its kind in the East Region) performed successfully. B3 completed and operational.', true],
        ['2022', 'Building 4 — Mother & Child Pavilion', 'Building 4 (B4) acquired from the Ministry of Health. Houses the dedicated Mother & Child Pavilion with neonatal intensive care unit. Average reaches 800 patients/month. Staff grows to 87.', false],
        ['2023', 'Recognition & Global Expansion', 'Eligible for government Check Santé / CSU programme. Care convention with Bertoua Airport. Six new Hope Clinics open globally (Mali, Nigeria, Mauritanie, Zimbabwe, Edea, Romania campaign). 15 functional Hope Clinics worldwide.', false],
        ['2024', '10 Years of Excellence', '68,791 patients treated over 10 years. 1,135 surgeries. 1,576 births. 23 health campaigns reaching 15,726 patients. 30,726+ patients in the most recent year across 12 Hope Clinics. A decade of compassionate, quality healthcare.', true],
      ] as [string, string, string, boolean][]).map(([value, title, t, key]) => ({ value, title, text: t, key })),
    },
  },
  {
    id: 'about_achievements', label: 'Achievements', help: 'Cards of notable achievements.',
    fields: [...head, cards('Achievements', 'Achievement')],
    defaults: {
      eyebrow: 'Milestones', title: 'Notable Achievements',
      items: [
        ['🫀', 'Pacemaker Implantations', '2 pacemakers successfully placed (2018 and 2020) — a remarkable regional achievement.'],
        ['🧠', 'Spinal Neurosurgery', 'Spinal surgery successfully performed — one of the most advanced procedures in the East Region.'],
        ['👶', 'Neonatal Intensive Care', 'Multiple premature births managed in the dedicated Mother & Child Pavilion (B4, 2023).'],
        ['🔬', 'Advanced Laboratory', 'Biochemistry automat, 31-parameter blood count (URIT 5160), electrophoresis chain, hormone testing.'],
        ['✈️', 'Bertoua Airport Convention', 'Care agreement signed with Bertoua Airport administration for staff and emergencies.'],
        ['🏥', 'Universal Health Coverage', 'Eligible for government Check Santé / CSU programme for affordable care for all Cameroonians.'],
        ['💊', 'Free Care for Indigents', 'Regular free treatment administered to vulnerable populations and the poorest community members.'],
        ['📦', 'FESIDEV Partnership', 'Multiple containers of state-of-the-art medical equipment donated — transforming the clinic\'s capabilities.'],
      ].map(card),
    },
  },
  {
    id: 'about_partners', label: 'Partners & affiliations', help: 'Logos of this page. The homepage has its own partners.',
    fields: [text('title', 'Title'), { k: 'logos', label: 'Logos', type: 'list', one: 'Logo', max: 20, item: [image('image', 'Logo'), text('label', 'Name', 60), link('href', 'Opens (optional)')] }],
    defaults: {
      title: 'Partners & Affiliations',
      logos: [['/images/partners/mercy-works.webp', 'Mercy Works', 'https://www.mercyworks.site'], ['/images/ZTF Image 02.png', 'ZTF Foundation', 'https://www.ztffoundation.org'], ['/images/partners/cmci.webp', 'CMFI / CMCI', ''], ['/images/partners/fesidev.webp', 'FESIDEV', ''], ['/images/Hope_Clinic_logo.jpg', 'Hope Clinic', '/']].map(([i, label, href]) => ({ image: i, label, href })),
    },
  },
  {
    id: 'about_ztf', label: 'ZTF Foundation', help: 'The foundation behind the vision.',
    fields: [image('image', 'Logo'), text('title', 'Title'), area('text', 'Text'), text('note', 'Small note', 200), buttons()],
    defaults: {
      image: '/images/ZTF Image 02.png', title: 'The Zacharias Tanee Fomum Foundation',
      text: 'Hope Clinic Koumé is a fruit of the vision of Late Rev. Prof. Zacharias Tanee Fomum — a man of God who committed his life to the transformation of societies through the power of the Gospel, resulting in ministries touching millions across Africa and the world.',
      note: 'Fondation ZTF — Déclaration n°: 452/ADR/JO6/APPA, Avril 21, 2010, Yaoundé',
      buttons: [{ label: 'ZTF Foundation', href: 'https://www.ztffoundation.org', style: 'blue' }, { label: 'Mercy Works', href: 'https://www.mercyworks.site', style: 'secondary' }],
    },
  },
  {
    id: 'about_seo', fixed: true, label: 'Google & sharing', help: 'What Google, WhatsApp and Facebook show for this page.',
    fields: [text('title', 'Title', 120), area('description', 'Description', 'About 150 characters.', 300), image('image', 'Picture', 'Best size: 1200 × 630.')],
    defaults: { title: 'About Hope Clinic Koumé — Our Story, Vision & Mission', description: 'The story, vision, mission, history and achievements of Hope Clinic Koumé, a Christian clinic of CMFI Mercy Works in Bertoua, Cameroon.', image: '' },
  },
];

export const normalizeAbout = (raw: unknown): HomeContent => normalizePage(ABOUT_SECTIONS, raw);

/** Settings as stored → About page (with the older `home_about_page` until the first publication). */
export function resolveAbout(map: Record<string, unknown> | null | undefined): HomeContent {
  if (map?.about_page && typeof map.about_page === 'object') return normalizeAbout(map.about_page);
  const old = (map?.home_about_page ?? {}) as { mission?: string; vision?: string; our_story?: string; core_values?: string[]; stats?: Obj[] };
  const sections: Record<string, Obj> = {};
  const story: Obj = {};
  if (old.our_story) story.text = old.our_story.startsWith(INTRO) ? old.our_story : `${INTRO}\n\n${old.our_story}`;
  if (Array.isArray(old.core_values) && old.core_values.length) story.values = old.core_values.map(t => ({ text: t }));
  sections.about_story = story;
  if (old.vision) sections.about_vision = { text: old.vision };
  if (old.mission) sections.about_mission = { text: old.mission };
  if (Array.isArray(old.stats) && old.stats.length) sections.about_stats = { items: old.stats.map(x => ({ value: x.value, label: x.label })) };
  return normalizeAbout({ sections });
}

/** The older setting, saved with each publication: its live event refreshes the pages visitors have open. */
export function legacyAbout(c: HomeContent): { key: string; value: unknown }[] {
  const s = c.sections;
  return [{
    key: 'home_about_page', value: {
      mission: s.about_mission.text, vision: s.about_vision.text, our_story: s.about_story.text,
      core_values: (s.about_story.values as Obj[]).map(x => x.text), stats: (s.about_stats.items as Obj[]).map(x => ({ value: x.value, label: x.label })),
    },
  }];
}

/** Plain words of the page for the assistant (shown sections only). */
export function aboutSummary(c: HomeContent): string[] {
  const on = new Set(c.layout.filter(l => l.on).map(l => l.id));
  const str = (o: Obj, k: string) => String(o[k] ?? '').replace(/\s+/g, ' ').trim();
  const list = (id: string, f: (x: Obj) => string, k = 'items') => (c.sections[id][k] as Obj[]).map(f).filter(Boolean).join('; ');
  const s = c.sections; const out: string[] = [];
  const add = (id: string, label: string, value: string) => { if (on.has(id) && value) out.push(`${label}: ${value}`); };
  add('about_story', 'Story', str(s.about_story, 'text'));
  add('about_story', 'Core values', list('about_story', x => str(x, 'text'), 'values'));
  add('about_mission', 'Mission', str(s.about_mission, 'text'));
  add('about_vision', 'Vision', str(s.about_vision, 'text'));
  add('about_stats', 'Key figures', list('about_stats', x => `${str(x, 'value')} ${str(x, 'label')}`.trim()));
  add('about_history', 'History', list('about_history', x => `${str(x, 'value')}: ${str(x, 'title')} (${str(x, 'text')})`));
  add('about_achievements', 'Achievements', list('about_achievements', x => `${str(x, 'title')}: ${str(x, 'text')}`));
  return out;
}
