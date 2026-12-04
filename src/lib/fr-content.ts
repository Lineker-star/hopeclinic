/**
 * French names and descriptions for services (by slug) and common medical
 * specialties. Used by the French booking pages when the CMS has no French
 * text yet; the same text was also saved in the database translation columns.
 */
export const DEPARTMENTS_FR: Record<string, { name: string; description: string }> = {
  emergency: { name: 'Urgences', description: 'Service d’urgences ouvert 24h/24 avec tri, réanimation et équipes d’intervention rapide prêtes pour toute urgence médicale.' },
  icu: { name: 'Soins intensifs', description: 'Unité de soins critiques avec assistance respiratoire, surveillance continue et traitement intensif dirigé par des spécialistes.' },
  surgery: { name: 'Chirurgie', description: 'Services chirurgicaux complets : chirurgie générale, césariennes et interventions mini-invasives.' },
  pediatrics: { name: 'Pédiatrie', description: 'Santé de l’enfant : vaccinations, soins néonatals et consultations pédiatriques spécialisées.' },
  cardiology: { name: 'Cardiologie', description: 'Diagnostic cardiaque avancé, ECG, surveillance cardiaque et suivi de la santé cardiovasculaire.' },
  gynecology: { name: 'Gynécologie et obstétrique', description: 'Santé de la femme : suivi prénatal, accouchement sécurisé, suivi postnatal et consultations gynécologiques.' },
  'internal-medicine': { name: 'Médecine interne', description: 'Consultations générales, suivi des maladies chroniques et prise en charge complète en médecine interne.' },
  laboratory: { name: 'Laboratoire et diagnostics', description: 'Laboratoire moderne : analyses de sang, d’urine, anatomopathologie et tests rapides.' },
  radiology: { name: 'Radiologie et imagerie', description: 'Radiographie numérique, échographie et imagerie avancée pour un diagnostic précis.' },
  pharmacy: { name: 'Pharmacie', description: 'Pharmacie sur place délivrant les médicaments prescrits, avec des pharmaciens qualifiés pendant les heures d’ouverture.' },
  maternity: { name: 'Maternité', description: 'Maternité sécurisée : accompagnement prénatal, accouchement assisté et suivi postnatal complet.' },
  dental: { name: 'Soins dentaires', description: 'Soins dentaires de base : extractions, plombages, détartrage et éducation à l’hygiène bucco-dentaire.' },
  spiritual: { name: 'Hope Clinique spirituelle', description: 'Ministère de prière, accompagnement spirituel et guérison spirituelle pour les patients et leurs familles.' },
  holistic: { name: 'Hope Clinique holistique', description: 'Conseil conjugal, orientation professionnelle, thérapie familiale et accompagnement global du bien-être.' },
  mobile: { name: 'Hope Clinique mobile', description: 'Campagnes médicales qui apportent les soins aux communautés éloignées de la Région de l’Est.' },
};

/** Specialty words → French (applied to comma-separated specialization lists). */
export const SPECIALTIES_FR: Record<string, string> = {
  'Pediatrics': 'Pédiatrie', 'Neonatal Care': 'Soins néonatals', 'Child Health': 'Santé de l’enfant',
  'Neurology': 'Neurologie', 'Neurosurgery': 'Neurochirurgie', 'Spinal Surgery': 'Chirurgie du rachis',
  'General Practice': 'Médecine générale', 'Hospital Administration': 'Administration hospitalière', 'Public Health': 'Santé publique',
  'Obstetrics': 'Obstétrique', 'Gynecology': 'Gynécologie', 'High-Risk Pregnancy': 'Grossesses à risque',
  'Cardiology': 'Cardiologie', 'Internal Medicine': 'Médecine interne', 'Echocardiography': 'Échocardiographie', 'Pacemaker Implantation': 'Pose de stimulateur cardiaque',
  'General Surgery': 'Chirurgie générale', 'Trauma Surgery': 'Traumatologie', 'Laparoscopic Surgery': 'Chirurgie laparoscopique',
};

export const specialtyFr = (s: string) => s.split(',').map(x => SPECIALTIES_FR[x.trim()] ?? x.trim()).join(', ');
