import type { Metadata } from 'next';
import { appLang } from '@/lib/app-i18n';

const UPDATED = '2026-12-05';
const EMAIL = 'hopeclinicbertoua@gmail.com';

type Section = [string, string[]];

const CONTENT: Record<'en' | 'fr', { title: string; intro: string; updated: string; sections: Section[] }> = {
  en: {
    title: 'Privacy policy',
    updated: 'Last updated',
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
    updated: 'Dernière mise à jour',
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

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const c = CONTENT[appLang((await params).locale)];
  return { title: c.title, description: c.intro.slice(0, 155) };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const lang = appLang((await params).locale);
  const c = CONTENT[lang];
  return (
    <div translate={lang === 'fr' ? 'no' : undefined} className="bg-surface-soft">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h1 className="text-3xl sm:text-4xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{c.title}</h1>
        <p className="mt-2 text-sm text-brand-muted">{c.updated}: {UPDATED}</p>
        <p className="mt-6 text-brand-body leading-relaxed">{c.intro}</p>
        {c.sections.map(([h, ps]) => (
          <section key={h} className="mt-8">
            <h2 className="text-lg font-bold text-brand-ink">{h}</h2>
            <ul className="mt-3 space-y-2.5 list-disc pl-5 text-brand-body leading-relaxed">
              {ps.map(p => <li key={p.slice(0, 40)}>{p}</li>)}
            </ul>
          </section>
        ))}
      </article>
    </div>
  );
}
