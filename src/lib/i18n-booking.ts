/**
 * Hand-written English / French text for the patient booking flow
 * (booking page, tracking page). On /fr pages this text is shown as written
 * and Google's automatic translator is told to leave it alone.
 */
export type PatientLang = 'en' | 'fr';
export const patientLang = (locale: unknown): PatientLang => (locale === 'fr' ? 'fr' : 'en');
export const localePrefix = (lang: PatientLang) => (lang === 'fr' ? '/fr' : '');
export const dateLocale = (lang: PatientLang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

export const BK = {
  en: {
    steps: ['Service', 'Doctor', 'Date & Time', 'Your Details', 'Confirm'],
    stepsAria: 'Booking steps',
    kicker: 'Online Booking', title: 'Book an Appointment', sub: 'No account needed · You’ll get a reference to track your booking',
    need: 'What do you need?', chooseDoctor: 'Choose a doctor', any: 'Any available doctor', fastest: 'Fastest — we assign the right specialist',
    yearsExp: (n: number) => `${n}+ years experience`, specialties: (n: number) => `${n} specialties`,
    selectDT: 'Select date & time', dateLbl: 'Date *',
    campaignDays: (a: string, b: string) => `Campaign days: ${a} – ${b}`,
    campaignOnly: (a: string, b: string) => `Campaign consultations take place from ${a} to ${b}.`,
    emergCall: (p: string) => ` For emergencies call ${p}.`,
    usuallyConsults: (doc: string, days: string) => `${doc} usually consults on ${days}. We will propose the closest slot.`,
    timeSlot: 'Time slot *', checking: 'Checking availability…', slotsAvail: (n: number) => `${n} slot${n === 1 ? '' : 's'} available`,
    passed: 'Passed', busy: 'Doctor busy', full: 'Full', last: 'Last spot',
    noSlots: 'No slots left on this day. Please choose another date.', chooseDate: 'Choose a date to see the available times.',
    details: 'Your details', fullName: 'Full name *', fullNamePh: 'Your full name', emailLbl: 'Email *', emailPh: 'your@email.com', emailBad: 'Please enter a valid email',
    phoneLbl: 'Phone / WhatsApp', phoneHint: 'Recommended: we confirm most appointments by phone or WhatsApp.', phoneBad: 'Please enter a valid phone number, or leave it empty',
    reasonLbl: 'Reason for visit *', reasonPh: 'Briefly describe your symptoms or reason for the appointment...',
    confirmTitle: 'Confirm your appointment',
    lService: 'Service', lDoctor: 'Doctor', lDate: 'Date', lTime: 'Time', lPatient: 'Patient', lContact: 'Contact', lReason: 'Reason', lName: 'Name', lPhone: 'Phone', lEmail: 'Email',
    offline1: 'Online booking is temporarily unavailable.', offline2: 'Send your request in one tap — your details are already filled in:',
    sendWa: 'Send via WhatsApp', call: 'Call',
    policy: 'Your request will be confirmed by our team. For cancellations, please let us know at least 24 hours in advance.',
    back: 'Back', next: 'Next', sending: 'Sending…', confirmBtn: 'Confirm appointment',
    already: 'Already booked?', trackLink: 'Track your appointment', emergency: 'Emergency 24/7:',
    errGeneric: 'Could not book the appointment. Please check your details.',
    received: 'Request received!', dup: 'You had already booked this slot, so we kept your existing request. ',
    confirmBy1: 'Our team will confirm your appointment by phone or email (', confirmBy2: '). Keep your reference to track it.',
    refLabel: 'Booking reference', copy: 'Copy reference', copied: 'Copied!', waUs: 'WhatsApp us', track: 'Track status', another: 'Book another',
    summaryTitle: 'Hope Clinic Koumé — appointment request', at: 'at',
    waMsg: (r: string, d: string, t: string) => `Hello Hope Clinic, I just booked an appointment online. Reference: ${r} (${d} at ${t}).`,
    calTitle: 'Hope Clinic Koumé appointment',
    calDetails: (r: string, s: string, d: string, url: string) => `Booking reference: ${r}\nService: ${s}\nDoctor: ${d}\nPending confirmation by the clinic. Track it: ${url}`,
  },
  fr: {
    steps: ['Service', 'Médecin', 'Date et heure', 'Vos coordonnées', 'Confirmer'],
    stepsAria: 'Étapes de la réservation',
    kicker: 'Réservation en ligne', title: 'Prendre rendez-vous', sub: 'Sans compte · Vous recevrez une référence pour suivre votre rendez-vous',
    need: 'De quoi avez-vous besoin ?', chooseDoctor: 'Choisissez un médecin', any: 'Tout médecin disponible', fastest: 'Le plus rapide — nous vous orientons vers le bon spécialiste',
    yearsExp: (n: number) => `${n}+ ans d’expérience`, specialties: (n: number) => `${n} spécialités`,
    selectDT: 'Choisissez la date et l’heure', dateLbl: 'Date *',
    campaignDays: (a: string, b: string) => `Jours de la campagne : du ${a} au ${b}`,
    campaignOnly: (a: string, b: string) => `Les consultations de la campagne ont lieu du ${a} au ${b}.`,
    emergCall: (p: string) => ` Pour une urgence, appelez le ${p}.`,
    usuallyConsults: (doc: string, days: string) => `${doc} consulte habituellement le : ${days}. Nous vous proposerons le créneau le plus proche.`,
    timeSlot: 'Créneau horaire *', checking: 'Vérification des disponibilités…', slotsAvail: (n: number) => `${n} créneau${n > 1 ? 'x' : ''} disponible${n > 1 ? 's' : ''}`,
    passed: 'Passé', busy: 'Médecin occupé', full: 'Complet', last: 'Dernière place',
    noSlots: 'Plus aucun créneau ce jour-là. Choisissez une autre date.', chooseDate: 'Choisissez une date pour voir les horaires disponibles.',
    details: 'Vos coordonnées', fullName: 'Nom complet *', fullNamePh: 'Votre nom complet', emailLbl: 'E-mail *', emailPh: 'votre@email.com', emailBad: 'Veuillez saisir un e-mail valide',
    phoneLbl: 'Téléphone / WhatsApp', phoneHint: 'Recommandé : nous confirmons la plupart des rendez-vous par téléphone ou WhatsApp.', phoneBad: 'Veuillez saisir un numéro valide, ou laissez le champ vide',
    reasonLbl: 'Motif de la consultation *', reasonPh: 'Décrivez brièvement vos symptômes ou le motif du rendez-vous…',
    confirmTitle: 'Confirmez votre rendez-vous',
    lService: 'Service', lDoctor: 'Médecin', lDate: 'Date', lTime: 'Heure', lPatient: 'Patient', lContact: 'Contact', lReason: 'Motif', lName: 'Nom', lPhone: 'Téléphone', lEmail: 'E-mail',
    offline1: 'La réservation en ligne est momentanément indisponible.', offline2: 'Envoyez votre demande en un clic — vos informations sont déjà remplies :',
    sendWa: 'Envoyer par WhatsApp', call: 'Appeler',
    policy: 'Votre demande sera confirmée par notre équipe. Pour annuler, merci de nous prévenir au moins 24 heures à l’avance.',
    back: 'Retour', next: 'Suivant', sending: 'Envoi…', confirmBtn: 'Confirmer le rendez-vous',
    already: 'Déjà réservé ?', trackLink: 'Suivre votre rendez-vous', emergency: 'Urgences 24h/24 :',
    errGeneric: 'Impossible d’enregistrer le rendez-vous. Vérifiez vos informations.',
    received: 'Demande reçue !', dup: 'Vous aviez déjà réservé ce créneau : nous avons conservé votre demande. ',
    confirmBy1: 'Notre équipe confirmera votre rendez-vous par téléphone ou par e-mail (', confirmBy2: '). Conservez votre référence pour le suivre.',
    refLabel: 'Référence de réservation', copy: 'Copier la référence', copied: 'Copié !', waUs: 'WhatsApp', track: 'Suivre le statut', another: 'Nouveau rendez-vous',
    summaryTitle: 'Hope Clinic Koumé — demande de rendez-vous', at: 'à',
    waMsg: (r: string, d: string, t: string) => `Bonjour Hope Clinic, je viens de prendre rendez-vous en ligne. Référence : ${r} (${d} à ${t}).`,
    calTitle: 'Rendez-vous Hope Clinic Koumé',
    calDetails: (r: string, s: string, d: string, url: string) => `Référence : ${r}\nService : ${s}\nMédecin : ${d}\nEn attente de confirmation par la clinique. Suivi : ${url}`,
  },
};

export const TR = {
  en: {
    kicker: 'Patients', title: 'Track My Appointment', sub: 'Enter the reference you received when booking',
    refLbl: 'Booking reference *', emailLbl: 'Email used for booking *', emailPh: 'your@email.com', check: 'Check status', reference: 'Reference',
    unavailable: 'Online tracking is temporarily unavailable. Please call or WhatsApp us with your reference.', notFound: 'No appointment found.', network: 'Network error. Please check your connection and try again.',
    status: {
      PENDING: ['Pending confirmation', 'We have received your request. Our team will call or email you to confirm.'],
      CONFIRMED: ['Confirmed', 'Your appointment is confirmed. Please arrive 15 minutes early with any previous medical records.'],
      RESCHEDULED: ['Rescheduled', 'Your appointment was moved to the date and time below. Contact us if it does not suit you.'],
      COMPLETED: ['Completed', 'This appointment has taken place. Thank you for trusting Hope Clinic.'],
      CANCELLED: ['Cancelled', 'This appointment was cancelled. You can book a new one at any time.'],
      NO_SHOW: ['Missed', 'This appointment was missed. Please book again if you still need care.'],
    } as Record<string, [string, string]>,
    gcal: 'Google Calendar', ics: 'Apple / Outlook (.ics)', cancel: 'Cancel appointment', cancelQ: 'Cancel this appointment?',
    cancelReason: 'Reason (optional), so we can help you better', cancelPh: 'e.g. I can’t come on that day', yesCancel: 'Yes, cancel it', keep: 'Keep my appointment',
    cancelErr: 'Could not cancel. Please call or WhatsApp us.', cancelNet: 'Network error. Please try again, or call or WhatsApp us.',
    newBooking: 'Book a new appointment', change: 'Need to change your appointment? Contact us with your reference:',
    noBooking: 'No booking yet?', book: 'Book an appointment', waText: (r: string) => `Hello Hope Clinic, about my appointment ${r}`,
    calTitle: 'Hope Clinic Koumé appointment', calDetails: (r: string, p: string) => `Booking reference: ${r}\nPlease arrive 15 minutes early. Emergency 24/7: ${p}`,
  },
  fr: {
    kicker: 'Patients', title: 'Suivre mon rendez-vous', sub: 'Saisissez la référence reçue lors de la réservation',
    refLbl: 'Référence de réservation *', emailLbl: 'E-mail utilisé pour la réservation *', emailPh: 'votre@email.com', check: 'Vérifier le statut', reference: 'Référence',
    unavailable: 'Le suivi en ligne est momentanément indisponible. Appelez-nous ou écrivez-nous sur WhatsApp avec votre référence.', notFound: 'Aucun rendez-vous trouvé.', network: 'Erreur réseau. Vérifiez votre connexion et réessayez.',
    status: {
      PENDING: ['En attente de confirmation', 'Nous avons bien reçu votre demande. Notre équipe vous appellera ou vous écrira pour la confirmer.'],
      CONFIRMED: ['Confirmé', 'Votre rendez-vous est confirmé. Merci d’arriver 15 minutes à l’avance avec vos anciens documents médicaux.'],
      RESCHEDULED: ['Déplacé', 'Votre rendez-vous a été déplacé à la date et à l’heure ci-dessous. Contactez-nous si cela ne vous convient pas.'],
      COMPLETED: ['Terminé', 'Ce rendez-vous a eu lieu. Merci de votre confiance en Hope Clinic.'],
      CANCELLED: ['Annulé', 'Ce rendez-vous a été annulé. Vous pouvez en prendre un nouveau à tout moment.'],
      NO_SHOW: ['Manqué', 'Ce rendez-vous a été manqué. Reprenez rendez-vous si vous avez encore besoin de soins.'],
    } as Record<string, [string, string]>,
    gcal: 'Google Agenda', ics: 'Apple / Outlook (.ics)', cancel: 'Annuler le rendez-vous', cancelQ: 'Annuler ce rendez-vous ?',
    cancelReason: 'Motif (facultatif), pour mieux vous aider', cancelPh: 'ex. Je ne peux pas venir ce jour-là', yesCancel: 'Oui, annuler', keep: 'Garder mon rendez-vous',
    cancelErr: 'Annulation impossible. Appelez-nous ou écrivez-nous sur WhatsApp.', cancelNet: 'Erreur réseau. Réessayez, ou appelez-nous / écrivez-nous sur WhatsApp.',
    newBooking: 'Prendre un nouveau rendez-vous', change: 'Besoin de modifier votre rendez-vous ? Contactez-nous avec votre référence :',
    noBooking: 'Pas encore de rendez-vous ?', book: 'Prendre rendez-vous', waText: (r: string) => `Bonjour Hope Clinic, au sujet de mon rendez-vous ${r}`,
    calTitle: 'Rendez-vous Hope Clinic Koumé', calDetails: (r: string, p: string) => `Référence : ${r}\nMerci d’arriver 15 minutes à l’avance. Urgences 24h/24 : ${p}`,
  },
};

const DAYS_FR: Record<string, string> = {
  Sundays: 'dimanche', Mondays: 'lundi', Tuesdays: 'mardi', Wednesdays: 'mercredi', Thursdays: 'jeudi', Fridays: 'vendredi', Saturdays: 'samedi',
  Sunday: 'dimanche', Monday: 'lundi', Tuesday: 'mardi', Wednesday: 'mercredi', Thursday: 'jeudi', Friday: 'vendredi', Saturday: 'samedi',
};
const dayFr = (s: string) => s.replace(/\b(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)days?\b/g, m => DAYS_FR[m] ?? m);

/** French version of the English messages produced by the booking rules and APIs. */
export function frMessage(msg: string): string {
  const rules: [RegExp, (...m: string[]) => string][] = [
    [/^The appointment date must be today or later/, () => 'La date du rendez-vous doit être aujourd’hui ou plus tard.'],
    [/^Appointments can be booked up to (\d+) days ahead/, (_, n) => `Les rendez-vous peuvent être pris jusqu’à ${n} jours à l’avance.`],
    [/^The clinic is closed for consultations on this day(?: \((.*?)\))?/, (_, l) => `La clinique est fermée pour les consultations ce jour-là${l ? ` (${l})` : ''}. Les urgences restent assurées 24h/24.`],
    [/^The clinic is closed on (\w+) for consultations/, (_, d) => `La clinique est fermée le ${DAYS_FR[d] ?? d} pour les consultations (urgences 24h/24).`],
    [/^Campaign consultations take place from (\S+) to (\S+?)\./, (_, a, b) => `Les consultations de la campagne ont lieu du ${a} au ${b}. Choisissez une date dans cette période.`],
    [/^(.*) is not available on this date(?: \((.*?)\))?/, (_, n, note) => `${n === 'This doctor' ? 'Ce médecin' : n} n’est pas disponible à cette date${note ? ` (${note})` : ''}. Choisissez une autre date ou « Tout médecin disponible ».`],
    [/^(.*) consults on (.*?)\. Choose/, (_, n, d) => `${n} consulte le : ${dayFr(d)}. Choisissez l’un de ces jours ou « Tout médecin disponible ».`],
    [/^This day is fully booked/, () => 'Cette journée est complète. Choisissez une autre date.'],
    [/^This service is fully booked on this day/, () => 'Ce service est complet ce jour-là. Choisissez une autre date.'],
    [/^This date is not available/, () => 'Cette date n’est pas disponible. Choisissez une autre date.'],
    [/^This time has already passed/, () => 'Cette heure est déjà passée. Choisissez un créneau plus tard.'],
    [/^(.*) is already booked at (\d\d:\d\d)/, (_, n, t) => `${n === 'This doctor' ? 'Ce médecin' : n} est déjà réservé à ${t}. Choisissez une autre heure.`],
    [/^The (\d\d:\d\d) slot just filled up/, (_, t) => `Le créneau de ${t} vient d’être complet. Choisissez une autre heure.`],
    [/^Please choose one of the available time slots/, () => 'Choisissez l’un des créneaux disponibles.'],
    [/^Too many booking attempts/, () => 'Trop de tentatives. Patientez quelques minutes, ou appelez-nous / écrivez-nous sur WhatsApp.'],
    [/^Too many attempts/, () => 'Trop de tentatives. Patientez quelques minutes et réessayez.'],
    [/^Please enter your full name/, () => 'Veuillez saisir votre nom complet.'],
    [/^Please enter a valid email address/, () => 'Veuillez saisir une adresse e-mail valide.'],
    [/^Please choose a date/, () => 'Veuillez choisir une date.'],
    [/^Please choose a time slot/, () => 'Veuillez choisir un créneau.'],
    [/^Please describe the reason for your visit/, () => 'Veuillez décrire le motif de votre visite.'],
    [/^Please enter a valid phone number/, () => 'Veuillez saisir un numéro de téléphone valide, ou laissez le champ vide.'],
    [/^No appointment matches this reference and email/, () => 'Aucun rendez-vous ne correspond à cette référence et à cet e-mail.'],
    [/^Reference number and email are required/, () => 'La référence et l’e-mail sont obligatoires.'],
    [/^This appointment can no longer be cancelled online/, () => 'Ce rendez-vous ne peut plus être annulé en ligne. Contactez-nous.'],
    [/^Choose MTN Mobile Money or Orange Money/, () => 'Choisissez MTN Mobile Money ou Orange Money.'],
    [/^Enter the transaction ID/, () => 'Saisissez l’identifiant de transaction reçu par SMS.'],
    [/^This appointment was cancelled/, () => 'Ce rendez-vous a été annulé.'],
    [/^This appointment date has passed/, () => 'La date de ce rendez-vous est passée.'],
  ];
  for (const [re, fn] of rules) { const m = msg.match(re); if (m) return fn(...m); }
  return msg;
}
export const localizeMessage = (lang: PatientLang, msg: string) => (lang === 'fr' ? frMessage(msg) : msg);
