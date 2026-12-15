import type { Metadata } from 'next';
import DoctorProfileClient from './DoctorProfileClient';
import { getDoctorMeta, getPageServer, clip } from '@/lib/server-content';
import { PageProvider } from '@/components/home/HomeContent';

type Props = { params: Promise<{ id: string; locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (id === 'first') return { title: 'Doctor profile', robots: { index: false } }; // the editor's preview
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

export default async function Page() {
  return <PageProvider page="doctor" initial={await getPageServer('doctor')}><DoctorProfileClient /></PageProvider>;
}
