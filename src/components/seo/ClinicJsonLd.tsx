import { DEFAULT_SITE_INFO } from '@/lib/site-settings';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org';

/** schema.org MedicalClinic data, so search engines (and Google Business Profile) match the site to the clinic. */
export default function ClinicJsonLd() {
  const i = DEFAULT_SITE_INFO;
  const data = {
    '@context': 'https://schema.org',
    '@type': ['MedicalClinic', 'Hospital'],
    '@id': `${SITE}/#clinic`,
    name: i.clinic_name,
    alternateName: 'Hope Clinic Bertoua',
    description: 'Christian medical centre of CMFI Mercy Works in Koumé, Bertoua: general medicine, surgery, maternity, paediatrics, dental care, laboratory and imaging. Emergencies 24/7.',
    url: SITE,
    logo: `${SITE}/icon.png`,
    image: `${SITE}/images/site/hero-surgery.webp`,
    telephone: i.emergency_phone.replace(/\s/g, ''),
    email: i.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Koumé-Bonis, opposite the Technical Inspection centre',
      addressLocality: 'Bertoua',
      addressRegion: 'East Region',
      addressCountry: 'CM',
    },
    geo: { '@type': 'GeoCoordinates', latitude: i.map_lat, longitude: i.map_lng },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${i.map_lat},${i.map_lng}`,
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '17:00' },
    ],
    availableService: { '@type': 'MedicalProcedure', name: 'Emergency care 24/7' },
    isAcceptingNewPatients: true,
    currenciesAccepted: 'XAF',
    paymentAccepted: 'Cash, MTN Mobile Money, Orange Money',
    sameAs: [i.facebook_url, i.instagram_url].filter(Boolean),
    potentialAction: { '@type': 'ReserveAction', target: `${SITE}/booking`, name: 'Book an appointment' },
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\u003c') }} />
  );
}
