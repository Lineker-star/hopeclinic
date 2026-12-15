/**
 * Article and doctor pages, booking, tracking, feedback, privacy and the app pages as data (see pages.ts).
 * Their words come from the dictionaries in code (page-words.ts): every text is a field, with its French.
 * No `@/` imports: the unit tests load this file directly with Node.
 */
import { image, seo, text, type Obj, type SectionDef } from './home-content.ts';
import { words } from './page-words.ts';
import { BK, TR } from './i18n-booking.ts';
import { APP } from './app-i18n.ts';
import { ARTICLE, DOCTOR, FEEDBACK, PRIVACY } from './page-texts.ts';

const SUFFIX = ' | Hope Clinic Koumé — CMFI Healthcare';
const photo = (src: string) => ({ extra: [image('image', 'Banner photo')], extraDefaults: { image: src } as Obj });
/** Google & sharing, with its French. */
const seoFr = (page: string, en: [string, string], fr: [string, string]): SectionDef => {
  const s = seo(page, ...en);
  return { ...s, defaults: { ...s.defaults, fr: { title: fr[0], description: fr[1] } } };
};

export const ARTICLE_PAGE: SectionDef[] = [
  { ...words('article_main', 'Article', 'Every article uses this page. The article itself is written in Admin → Blog; here are the words around it.', ARTICLE, null), linked: 'blog' },
];

export const DOCTOR_PAGE: SectionDef[] = [
  { ...words('doctor_main', 'Doctor profile', 'Every doctor’s profile uses this page. The profile itself is written in Admin → Doctors; here are the titles and buttons around it.', DOCTOR, null), linked: 'doctors' },
];

export const BOOKING_PAGE: SectionDef[] = [
  words('booking_form', 'Booking form', 'Banner and every word of the booking steps. Opening days and times are in Admin → Schedule.', BK.en, BK.fr, photo('/images/site/page-booking.webp')),
  seoFr('booking', ['Book an Appointment — Hope Clinic Koumé, Bertoua', 'Book a consultation at Hope Clinic Koumé online in a few steps, without an account. You receive a reference to follow your booking.'],
    ['Prendre rendez-vous — Hope Clinic Koumé, Bertoua', 'Réservez une consultation à Hope Clinic Koumé en ligne en quelques étapes, sans compte. Vous recevez une référence pour suivre votre rendez-vous.']),
];

export const TRACKER_PAGE: SectionDef[] = [
  words('tracker_main', 'Track a booking', 'Banner, form and messages of the page where patients follow their booking.', TR.en, TR.fr, photo('/images/site/page-booking.webp')),
  seoFr('tracker', ['Track My Appointment — Hope Clinic Koumé', 'Check the status of your Hope Clinic Koumé appointment with your booking reference and email.'],
    ['Suivre mon rendez-vous — Hope Clinic Koumé', 'Consultez le statut de votre rendez-vous à Hope Clinic Koumé avec votre référence et votre e-mail.']),
];

export const FEEDBACK_PAGE: SectionDef[] = [
  words('feedback_main', 'Feedback form', 'Page opened from the link sent to patients after their visit.', FEEDBACK.en, FEEDBACK.fr, photo('/images/site/page-booking.webp')),
];

export const PRIVACY_PAGE: SectionDef[] = [
  words('privacy_main', 'Privacy policy', 'Text of the privacy policy. To add a paragraph or a part, add a block under it.', PRIVACY.en, PRIVACY.fr),
  seoFr('privacy', [`Privacy policy${SUFFIX}`, PRIVACY.en.intro.slice(0, 155)], [`Politique de confidentialité${SUFFIX}`, PRIVACY.fr.intro.slice(0, 155)]),
];

const INSTALL = ['installTitle', 'installSub', 'installBtn', 'installDone', 'openApp', 'googlePlayTop', 'googlePlay', 'apkHelp', 'autoUpdate', 'features', 'installAndroid', 'installAndroidSteps', 'installIos', 'installIosSteps', 'installDesktop', 'installDesktopSteps', 'scan'];
export const APP_PAGE: SectionDef[] = [
  words('app_main', 'Download the app', 'Page explaining how to install the app. The screen inside the phone picture uses the app’s own words.', APP.en, APP.fr,
    { pick: INSTALL, extra: [text('badge', 'Badge', 80)], extraDefaults: { badge: 'Android · iPhone · Windows · Mac', fr: { badge: 'Android · iPhone · Windows · Mac' } } }),
  seoFr('app', [`${APP.en.installTitle}${SUFFIX}`, APP.en.installSub], [`${APP.fr.installTitle}${SUFFIX}`, APP.fr.installSub]),
];

export const VISITS_PAGE: SectionDef[] = [
  words('visits_main', 'My appointments', 'App screen listing the bookings saved on the patient’s phone.', APP.en, APP.fr,
    { pick: ['myTitle', 'mySub', 'empty', 'emptyHint', 'bookNow', 'addTitle', 'refPh', 'emailPh', 'add', 'adding', 'remove', 'track', 'refresh', 'notFound', 'offline', 'notifyOn', 'notifyOff', 'status', 'pushUnsupported', 'pushIos', 'pushDenied'] }),
];

export const MORE_PAGE: SectionDef[] = [
  words('more_main', 'More', 'App screen with the other pages, contacts, notifications and settings.', APP.en, APP.fr,
    { pick: ['explore', 'tiles', 'contactUs', 'emergency', 'whatsapp', 'directions', 'services', 'pushTitle', 'pushEnable', 'pushDisable', 'pushUnsupported', 'pushIos', 'pushDenied', 'topicUpdates', 'topicNews', 'settings', 'language', 'install', 'installed', 'installSub', 'autoUpdate', 'shareApp', 'website', 'privacy', 'version'] }),
];
