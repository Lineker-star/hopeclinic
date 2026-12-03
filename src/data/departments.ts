import type { Department } from '@/types';

export const departments: Department[] = [
  {
    id: '1', slug: 'emergency', name: 'Emergency Care',
    description: '24/7 staffed emergency unit with triage, resuscitation, and rapid response teams ready for any medical crisis.',
    iconName: 'AlertTriangle', imageUrl: '/images/site/dept-emergency.webp',
    isActive: true, order: 1, color: '#DC2626'
  },
  {
    id: '2', slug: 'icu', name: 'Intensive Care Unit',
    description: 'Critical care facility with ventilator support, continuous monitoring, and specialist-led intensive treatment.',
    iconName: 'Activity', imageUrl: '/images/site/dept-icu.webp',
    isActive: true, order: 2, color: '#7C3AED'
  },
  {
    id: '3', slug: 'surgery', name: 'Surgical Procedures',
    description: 'Comprehensive surgical services including general surgery, caesarean sections, and minimally invasive procedures.',
    iconName: 'Scissors', imageUrl: '/images/site/dept-surgery.webp',
    isActive: true, order: 3, color: '#2563EB'
  },
  {
    id: '4', slug: 'pediatrics', name: 'Pediatrics',
    description: 'Dedicated child health services including vaccinations, neonatal care, and specialized pediatric consultations.',
    iconName: 'Baby', imageUrl: '/images/site/dept-pediatrics.webp',
    isActive: true, order: 4, color: '#F59E0B'
  },
  {
    id: '5', slug: 'cardiology', name: 'Cardiology',
    description: 'Advanced heart diagnostics, ECG, cardiac monitoring, and cardiovascular health management.',
    iconName: 'Heart', imageUrl: '/images/site/dept-cardiology.webp',
    isActive: true, order: 5, color: '#EF4444'
  },
  {
    id: '6', slug: 'gynecology', name: 'Gynecology & Obstetrics',
    description: "Complete women's health services: prenatal care, safe delivery, postnatal care, and gynecological consultations.",
    iconName: 'Users', imageUrl: '/images/site/dept-gynecology.webp',
    isActive: true, order: 6, color: '#EC4899'
  },
  {
    id: '7', slug: 'internal-medicine', name: 'Internal Medicine',
    description: 'General consultations, chronic disease management, and comprehensive internal medicine care.',
    iconName: 'Stethoscope', imageUrl: '/images/site/dept-internal-medicine.webp',
    isActive: true, order: 7, color: '#0891B2'
  },
  {
    id: '8', slug: 'laboratory', name: 'Laboratory & Diagnostics',
    description: 'Modern diagnostic laboratory offering blood tests, urinalysis, pathology, and rapid test services.',
    iconName: 'FlaskConical', imageUrl: '/images/site/dept-laboratory.webp',
    isActive: true, order: 8, color: '#059669'
  },
  {
    id: '9', slug: 'radiology', name: 'Radiology & Imaging',
    description: 'Digital X-ray, ultrasound scanning, and advanced imaging services for accurate diagnosis.',
    iconName: 'Scan', imageUrl: '/images/site/dept-radiology.webp',
    isActive: true, order: 9, color: '#6366F1'
  },
  {
    id: '10', slug: 'pharmacy', name: 'Pharmacy',
    description: 'On-site pharmacy dispensing prescribed medications with qualified pharmacists available during working hours.',
    iconName: 'Pill', imageUrl: '/images/site/dept-pharmacy.webp',
    isActive: true, order: 10, color: '#14B8A6'
  },
  {
    id: '11', slug: 'maternity', name: 'Maternity & Midwifery',
    description: 'Safe maternity care including prenatal support, skilled delivery, and comprehensive postnatal services.',
    iconName: 'HeartHandshake', imageUrl: '/images/site/dept-maternity.webp',
    isActive: true, order: 11, color: '#F472B6'
  },
  {
    id: '12', slug: 'dental', name: 'Dental Care',
    description: 'Basic dental services including extractions, fillings, cleaning, and oral health education.',
    iconName: 'Smile', imageUrl: '/images/site/dept-dental.webp',
    isActive: true, order: 12, color: '#F97316'
  },
  {
    id: '13', slug: 'spiritual', name: 'Hope Spiritual Clinic',
    description: 'Prayer ministry, spiritual counseling, and holistic spiritual healing for patients and their families.',
    iconName: 'BookOpen', imageUrl: '/images/site/dept-spiritual.webp',
    isActive: true, order: 13, color: '#8B5CF6'
  },
  {
    id: '14', slug: 'holistic', name: 'Hope Holistic Clinic',
    description: 'Marital counseling, career guidance, family therapy, and comprehensive holistic wellbeing support.',
    iconName: 'Leaf', imageUrl: '/images/site/dept-holistic.webp',
    isActive: true, order: 14, color: '#84CC16'
  },
  {
    id: '15', slug: 'mobile', name: 'Hope Mobile Clinic',
    description: 'Outreach medical campaigns bringing healthcare to remote communities across the East Region.',
    iconName: 'Truck', imageUrl: '/images/site/dept-mobile.webp',
    isActive: true, order: 15, color: '#D97706'
  },
];

export const featuredDepartments = departments.slice(0, 6);
