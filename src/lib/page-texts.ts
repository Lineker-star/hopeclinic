/**
 * Texts of pages that were written in code, with their French. The live editor shows them as fields
 * (see page-words.ts and other-pages.ts). No `@/` imports: the unit tests load this file directly with Node.
 */
import { APP } from './app-i18n.ts';

const EMAIL = 'hopeclinicbertoua@gmail.com';

export const FEEDBACK = {
  en: {
    kicker: 'Your opinion', title: 'How was your visit?', hello: (n: string) => `Thank you, ${n}, for trusting Hope Clinic Koumé.`,
    question: 'How would you rate your visit?', labels: ['Very poor', 'Poor', 'Okay', 'Good', 'Excellent'],
    comment: 'Tell us more (optional)', commentPh: 'What went well? What could we do better?',
    publish: 'You may share my comment on the website (we show only the name below)', name: 'Name to show', namePh: 'e.g. Marie N.',
    send: 'Send my feedback', sending: 'Sending…', thanks: 'Thank you for your feedback!',
    thanksText: 'Your opinion helps us care better for every patient. May God bless you.', update: 'You already rated this visit. You can update your feedback below.',
    invalid: 'This feedback link is not valid or has expired.', back: 'Back to the website', error: 'Could not send. Please try again.',
  },
  fr: {
    kicker: 'Votre avis', title: 'Comment s’est passée votre visite ?', hello: (n: string) => `Merci, ${n}, pour votre confiance en Hope Clinic Koumé.`,
    question: 'Quelle note donnez-vous à votre visite ?', labels: ['Très mauvais', 'Mauvais', 'Correct', 'Bien', 'Excellent'],
    comment: 'Dites-nous en plus (facultatif)', commentPh: 'Qu’est-ce qui s’est bien passé ? Que pouvons-nous améliorer ?',
    publish: 'Vous pouvez publier mon commentaire sur le site (seul le nom ci-dessous est affiché)', name: 'Nom à afficher', namePh: 'ex. Marie N.',
    send: 'Envoyer mon avis', sending: 'Envoi…', thanks: 'Merci pour votre avis !',
    thanksText: 'Votre avis nous aide à mieux soigner chaque patient. Que Dieu vous bénisse.', update: 'Vous avez déjà noté cette visite. Vous pouvez modifier votre avis ci-dessous.',
    invalid: 'Ce lien d’avis n’est pas valide ou a expiré.', back: 'Retour au site', error: 'Envoi impossible. Veuillez réessayer.',
  },
};

export const PRIVACY: Record<'en' | 'fr', { title: string; updated: string; date: string; intro: string; sections: [string, string[]][] }> = {
  en: {
    title: 'Privacy policy',
    updated: 'Last updated', date: '2026-12-05',
    intro: 'This policy explains what information Hope Clinic Koumé (CMFI Mercy Works, Bertoua, Cameroon) collects through this website and the Hope Clinic app (web app and Android app), why, and the choices you have. The app and the website are the same service and follow this same policy.',
    sections: [
      ['What we collect', [
        'Appointment requests: your name, phone number, email address, the date and time you choose, the doctor or department, the reason for the visit and any note you add. We use them to arrange, confirm, change or remind you of your appointment.',
        'Contact and feedback forms: your name, contact details and message, or your rating and comments after a visit.',
        'Newsletter: your email address, if you subscribe.',
        'Notifications: if you turn on notifications, your browser gives us a technical address for your device (a push subscription), your language and the booking references you chose to follow. It does not identify you by name.',
        'On your device only: the app keeps your bookings, your notification choices and recent pages in your device’s storage so they work offline. You can remove them at any time (see “Your choices”).',
      ]],
      ['What we do not collect', [
        'No account or password is needed to use the app. We do not use advertising, we do not sell or rent your data, and we do not track your location.',
        'Do not send medical records or test results through the forms; bring them to the clinic.',
      ]],
      ['How we use and share it', [
        'Only clinic staff who handle appointments can see your request, and the doctor you booked receives the details of your appointment.',
        'We use trusted service providers to run the service: Supabase (secure database), Vercel (hosting), Resend (sending emails) and, if text messages are enabled, an SMS provider. Push notifications are delivered through your browser’s notification service (for example Google or Apple). These providers process data only on our behalf.',
        'We may disclose information when required by law or to protect a person’s vital interests in an emergency.',
      ]],
      ['How long we keep it', [
        'Appointment records are kept as long as needed for your care and for the clinic’s records. Notification subscriptions are deleted when you turn notifications off or when your device stops accepting them.',
      ]],
      ['Security', [
        'Data is sent over encrypted connections (HTTPS) and stored in a protected database. Staff access is protected by a password (with an optional second verification step) and is logged.',
      ]],
      ['Your choices and rights', [
        'Turn notifications off at any time in the app (More → Notifications) or in your phone’s settings.',
        'Remove the bookings saved on your device from “My appointments”, or clear the app’s data in your phone’s settings.',
        `To see, correct or delete the information we hold about you, or to cancel an appointment, email ${EMAIL} or call the clinic. We answer within 30 days.`,
      ]],
      ['Children', [
        'Appointments for a child should be made by a parent or guardian.',
      ]],
      ['Changes and contact', [
        `We will update this page if this policy changes. Questions: ${EMAIL} — Hope Clinic Koumé, Bertoua, East Region, Cameroon.`,
      ]],
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    updated: 'Dernière mise à jour', date: '2026-12-05',
    intro: 'Cette politique explique quelles informations Hope Clinic Koumé (CMFI Mercy Works, Bertoua, Cameroun) recueille par ce site et par l’application Hope Clinic (application web et application Android), pourquoi, et quels sont vos choix. L’application et le site sont le même service et suivent cette même politique.',
    sections: [
      ['Ce que nous recueillons', [
        'Demandes de rendez-vous : vos nom, numéro de téléphone, adresse e-mail, la date et l’heure choisies, le médecin ou le service, le motif de la visite et toute remarque ajoutée. Nous les utilisons pour organiser, confirmer, modifier ou vous rappeler votre rendez-vous.',
        'Formulaires de contact et d’avis : vos nom, coordonnées et message, ou votre note et vos commentaires après une visite.',
        'Lettre d’information : votre adresse e-mail, si vous vous abonnez.',
        'Notifications : si vous les activez, votre navigateur nous transmet une adresse technique de votre appareil (abonnement push), votre langue et les références de rendez-vous que vous suivez. Elle ne vous identifie pas par votre nom.',
        'Sur votre appareil uniquement : l’application garde vos rendez-vous, vos choix de notifications et les pages récentes dans la mémoire de votre appareil pour fonctionner hors ligne. Vous pouvez les supprimer à tout moment (voir « Vos choix »).',
      ]],
      ['Ce que nous ne recueillons pas', [
        'Aucun compte ni mot de passe n’est nécessaire. Nous n’utilisons pas de publicité, nous ne vendons ni ne louons vos données et nous ne suivons pas votre position.',
        'N’envoyez pas de dossiers médicaux ou de résultats d’analyses par les formulaires ; apportez-les à la clinique.',
      ]],
      ['Utilisation et partage', [
        'Seul le personnel de la clinique qui gère les rendez-vous voit votre demande, et le médecin choisi reçoit les détails de votre rendez-vous.',
        'Nous utilisons des prestataires de confiance : Supabase (base de données sécurisée), Vercel (hébergement), Resend (envoi d’e-mails) et, si les SMS sont activés, un fournisseur de SMS. Les notifications passent par le service de notification de votre navigateur (par exemple Google ou Apple). Ces prestataires traitent les données uniquement pour notre compte.',
        'Nous pouvons communiquer des informations si la loi l’exige ou pour protéger les intérêts vitaux d’une personne en cas d’urgence.',
      ]],
      ['Durée de conservation', [
        'Les rendez-vous sont conservés aussi longtemps que nécessaire pour vos soins et les dossiers de la clinique. Les abonnements aux notifications sont supprimés quand vous désactivez les notifications ou quand votre appareil ne les accepte plus.',
      ]],
      ['Sécurité', [
        'Les données circulent par des connexions chiffrées (HTTPS) et sont stockées dans une base protégée. L’accès du personnel est protégé par un mot de passe (avec une seconde vérification facultative) et il est journalisé.',
      ]],
      ['Vos choix et vos droits', [
        'Désactivez les notifications à tout moment dans l’application (Plus → Notifications) ou dans les réglages du téléphone.',
        'Supprimez les rendez-vous enregistrés sur l’appareil depuis « Mes rendez-vous », ou effacez les données de l’application dans les réglages du téléphone.',
        `Pour consulter, corriger ou supprimer vos informations, ou annuler un rendez-vous, écrivez à ${EMAIL} ou appelez la clinique. Nous répondons sous 30 jours.`,
      ]],
      ['Enfants', [
        'Le rendez-vous d’un enfant doit être pris par un parent ou un tuteur.',
      ]],
      ['Modifications et contact', [
        `Nous mettrons cette page à jour si la politique change. Questions : ${EMAIL} — Hope Clinic Koumé, Bertoua, Région de l’Est, Cameroun.`,
      ]],
    ],
  },
};

/** Words around every article (the article itself is written in Admin → Blog). French pages are translated automatically. */
export const ARTICLE = {
  home: 'Home', blog: 'Blog', minRead: 'min read', author: 'Hope Clinic',
  previous: 'Previous', next: 'Next', back: 'Back to All Articles',
  notFound: 'Post Not Found', notFoundText: "This article doesn't exist or has been removed.", backBlog: 'Back to Blog',
};

/** Words around every doctor's profile (the profile itself is written in Admin → Doctors). */
export const DOCTOR = {
  home: 'Home', doctors: 'Doctors', featured: 'Featured Specialist', reviews: (n: number) => `· ${n} reviews`,
  book: 'Book Appointment', message: 'Send Message', about: (name: string) => `About ${name}`, noBio: 'Biography coming soon.',
  fee: 'Consultation Fee', quick: 'Quick Info', specialty: 'Specialty', experience: 'Experience', years: (n: number) => `${n}+ years`,
  languages: 'Languages', email: 'Email', phone: 'Phone',
  cv: 'Curriculum Vitae', cvText: 'Full academic and professional CV available for download.', cvBtn: 'Download CV (PDF)',
  education: 'Education & Training', noEducation: 'Education details coming soon.', certifications: 'Certifications', achievements: 'Achievements', publications: 'Publications',
  ctaKicker: 'Ready to Get Started?', ctaTitle: (name: string) => `Schedule a Consultation with ${name}`, ctaText: 'Book an appointment today and take the first step toward better health.',
  notFound: 'Doctor Not Found', notFoundText: "This profile doesn't exist or has been removed.", backDoctors: 'Back to Doctors',
};

/** Mobile Money box on the booking confirmation and the tracker. */
export const MONEY = {
  en: {
    title: 'Pay by Mobile Money (optional)',
    fee: 'Consultation fee',
    mtnHow: 'Dial *126# → Transfer money → enter the number below.',
    orangeHow: 'Dial #150# → Transfer → enter the number below.',
    name: 'Name',
    noteRef: (r: string) => `Write your reference ${r} as the payment reason.`,
    reportQ: 'Already paid? Tell us the transaction ID from your confirmation SMS:',
    method: 'Paid with', txPh: 'Transaction ID', amountPh: 'Amount (XAF)', send: 'Send',
    sent: 'Thank you. We will check your payment and confirm it.',
    pending: 'Payment reported — the clinic is checking it.',
    paid: 'Payment received. Thank you.',
    err: 'Could not send. Please try again, or show your SMS at the clinic.',
    copy: 'Copy number',
  },
  fr: {
    title: 'Payer par Mobile Money (facultatif)',
    fee: 'Frais de consultation',
    mtnHow: 'Composez *126# → Transfert d’argent → saisissez le numéro ci-dessous.',
    orangeHow: 'Composez #150# → Transfert → saisissez le numéro ci-dessous.',
    name: 'Nom',
    noteRef: (r: string) => `Indiquez votre référence ${r} comme motif du paiement.`,
    reportQ: 'Déjà payé ? Indiquez l’identifiant de transaction reçu par SMS :',
    method: 'Payé avec', txPh: 'Identifiant de transaction', amountPh: 'Montant (XAF)', send: 'Envoyer',
    sent: 'Merci. Nous allons vérifier votre paiement et le confirmer.',
    pending: 'Paiement signalé — la clinique le vérifie.',
    paid: 'Paiement reçu. Merci.',
    err: 'Envoi impossible. Réessayez, ou montrez votre SMS à la clinique.',
    copy: 'Copier le numéro',
  },
};

const NOTIFY = ['savedToDevice', 'notifyOn', 'notifyOff', 'notifyHelp', 'myTitle', 'pushUnsupported', 'pushIos', 'pushDenied'] as const;
const pick = <T extends object>(o: T, keys: readonly (keyof T)[]) => Object.fromEntries(keys.map(k => [k, o[k]])) as T;
/** The two boxes shown after a booking and on the tracker: notifications, then Mobile Money. */
export const BOXES = {
  en: { notify: pick(APP.en, NOTIFY), money: MONEY.en },
  fr: { notify: pick(APP.fr, NOTIFY), money: MONEY.fr },
};
