import type { Metadata } from 'next';
import DoctorProfileClient from './DoctorProfileClient';
import { getDoctorMeta, clip } from '@/lib/server-content';

type Props = { params: Promise<{ id: string; locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const d = await getDoctorMeta(id);
  if (!d) return { title: 'Doctor not found' };
  const title = `${d.name}${d.specialization ? ` — ${d.specialization}` : ''}`;
  const description = clip(d.bio || `Book an appointment with ${d.name} at Hope Clinic Koumé, Bertoua.`);
  return {
    title,
    description,
    alternates: { canonical: `/doctors/${id}` },
    openGraph: { type: 'profile', title, description, images: d.image ? [{ url: d.image, alt: d.name }] : undefined },
  };
}

export default function DoctorProfilePage() {
  return <DoctorProfileClient />;
}
