'use client';
import type { ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from '@/components/ui/SafeImage';
import { Star, Calendar, Globe, Award } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { doctors as SEED_DOCTORS } from '@/data/doctors';
import { RowText, useSection } from '@/components/home/HomeContent';
import { Banner, CallToAction, Counted, Sections } from './PageParts';

type DoctorRow = Record<string, unknown>;

async function fetchDoctors(): Promise<DoctorRow[]> {
  try {
    const res = await fetch('/api/admin/doctors');
    if (res.ok) {
      const data = await res.json() as DoctorRow[];
      const active = data.filter(d => d.is_active !== false);
      if (active.length > 0) return active;
    }
  } catch (e) {
    console.warn('[fetchDoctors] falling back to built-in list', e);
  }
  return SEED_ROWS;
}

const SEED_ROWS: DoctorRow[] = SEED_DOCTORS.filter(d => d.isActive).map(d => ({
  id:               d.id,
  name:             d.name,
  title_prefix:     d.titlePrefix,
  specialization:   d.specialization,
  image_url:        d.imageUrl,
  experience_years: d.experience,
  languages:        d.languages,
  available_days:   d.availableDays,
}));

const Hero = () => <Banner id="doctors_hero" />;
const Cta = () => <CallToAction id="doctors_cta" className="web-only" />;

function List() {
  const sec = useSection('doctors_list');
  const fr = (usePathname() ?? '').startsWith('/fr');
  const { data: doctors, loading } = useSupabaseRealtime<DoctorRow[]>('doctors', fetchDoctors, SEED_ROWS);
  return (
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="web-only text-center mb-10">
          <h2 className="text-3xl font-bold text-brand-ink gold-underline gold-underline-center"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {sec.t('title')}
          </h2>
          <p className="text-brand-body mt-5">
            <Counted sec={sec} k="text" n={doctors.length} />
          </p>
        </div>

        {/* Installed app: a compact list (photo, name, specialty, one-tap booking) */}
        <ul className="app-only space-y-2.5">
          {doctors.map(doctor => {
            const id = String(doctor.id);
            const name = `${(doctor.title_prefix ?? doctor.titlePrefix ?? 'Dr.') as string} ${(doctor.name ?? '') as string}`;
            const img = (doctor.image_url ?? doctor.imageUrl ?? '') as string;
            const exp = (doctor.experience_years ?? doctor.experience ?? 0) as number;
            const days = (doctor.available_days ?? doctor.availableDays ?? []) as string[];
            return (
              <li key={id} className="flex items-center gap-3 bg-white rounded-2xl p-2.5 border border-brand-blue-100 shadow-sm">
                <Link href={`/doctors/${id}`} className="relative w-16 h-16 rounded-2xl overflow-hidden bg-brand-blue-50 shrink-0">
                  {img && <Image src={img} alt={name} fill sizes="64px" className="object-cover object-top" />}
                </Link>
                <Link href={`/doctors/${id}`} className="flex-1 min-w-0">
                  <p className="font-bold text-brand-ink text-sm truncate">{name}</p>
                  <p className="text-xs text-brand-body leading-snug line-clamp-2"><RowText row={doctor} k="specialization" /></p>
                  <p className="text-[11px] text-brand-muted mt-0.5 truncate">{exp ? `${exp}+ yrs · ` : ''}{days.slice(0, 3).map(d => d.slice(0, 3)).join(' · ')}</p>
                </Link>
                <Link href={`/booking?doctor=${encodeURIComponent(id)}`} className="shrink-0 bg-brand-yellow-400 text-brand-ink rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-transform" translate="no">
                  {fr ? 'RDV' : 'Book'}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="web-only">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-md animate-pulse">
                <div className="h-72 bg-brand-blue-50" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-brand-blue-100 rounded w-3/4" />
                  <div className="h-3 bg-brand-blue-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {doctors.map((doctor) => {
              const id          = doctor.id as string;
              const name        = (doctor.name ?? '') as string;
              const titlePrefix = (doctor.title_prefix ?? doctor.titlePrefix ?? 'Dr.') as string;
              const imgUrl      = (doctor.image_url ?? doctor.imageUrl ?? '') as string;
              const exp         = (doctor.experience_years ?? doctor.experience ?? 0) as number;
              const langs       = (doctor.languages ?? []) as string[];
              const days        = (doctor.available_days ?? doctor.availableDays ?? []) as string[];

              return (
                <div key={id}
                  className="bg-white rounded-2xl overflow-hidden shadow-brand hover:shadow-brand-lg hover:-translate-y-1 transition-all duration-300 group border-b-4 border-brand-yellow-400">
                  <div className="relative h-72 overflow-hidden bg-brand-blue-50">
                    {imgUrl && (
                      <Image src={imgUrl} alt={`${titlePrefix} ${name}`} fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-blue-700/95 to-transparent" />
                    {sec.on('stars') && <div className="absolute top-3 right-3 flex gap-0.5">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 text-brand-yellow-500 fill-brand-yellow-400" />)}
                    </div>}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-white font-bold text-xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                        {titlePrefix} {name}
                      </h3>
                      <p className="text-brand-yellow-300 text-sm font-bold"><RowText row={doctor} k="specialization" /></p>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="flex items-center gap-2 bg-brand-blue-50 rounded-lg p-2.5">
                        <Award className="w-4 h-4 text-brand-ink flex-shrink-0" />
                        <div>
                          <p className="text-brand-ink font-bold text-sm">{exp}+ yrs</p>
                          <p className="text-brand-muted text-xs">Experience</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-brand-blue-50 rounded-lg p-2.5">
                        <Globe className="w-4 h-4 text-brand-ink flex-shrink-0" />
                        <div>
                          <p className="text-brand-ink font-bold text-sm">{langs.length} lang{langs.length !== 1 ? 's' : ''}</p>
                          <p className="text-brand-muted text-xs">Spoken</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {days.slice(0, 3).map((day: string) => (
                        <span key={day} className="text-xs px-2 py-0.5 bg-brand-blue-50 text-brand-ink rounded-full border border-brand-blue-100 flex items-center gap-1">
                          <Calendar className="w-2.5 h-2.5" />{day.slice(0, 3)}
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/doctors/${id}`}
                        className="flex-1 text-center border-2 border-brand-blue-600 text-brand-ink py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-50 transition-colors">
                        {sec.t('profile')}
                      </Link>
                      <Link href={`/booking?doctor=${encodeURIComponent(String(id))}`}
                        className="flex-1 text-center bg-brand-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
                        {sec.t('book')}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </section>
  );
}

const VIEW: Record<string, ComponentType> = { doctors_hero: Hero, doctors_list: List, doctors_cta: Cta };
export default function DoctorsSections() {
  return <Sections view={VIEW} />;
}
