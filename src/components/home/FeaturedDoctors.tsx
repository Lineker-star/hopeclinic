'use client';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { ArrowRight, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { fadeInUp, staggerContainer, viewportOnce } from '@/lib/animations';
import { featuredDoctors } from '@/data/doctors';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { initials } from '@/lib/utils';

interface DoctorRow {
  id: string; name: string; title_prefix?: string; titlePrefix?: string;
  specialization?: string; bio?: string;
  image_url?: string; imageUrl?: string;
  experience_years?: number; experience?: number;
  languages?: string[];
  department?: string;
  is_featured?: boolean; is_active?: boolean;
}

const seedFallback: DoctorRow[] = featuredDoctors.map(d => ({
  id: d.id, name: d.name, titlePrefix: d.titlePrefix,
  specialization: d.specialization, bio: d.bio,
  imageUrl: d.imageUrl, experience: d.experience,
  languages: d.languages, department: d.department,
}));

export default function FeaturedDoctors() {
  const { data: rawDoctors } = useSupabaseData<DoctorRow>('doctors', {
    filter: { is_active: true },
    orderBy: 'order_index',
    fallback: seedFallback,
    realtimeTable: 'doctors',
  });

  const featured = rawDoctors.filter(d => d.is_featured);
  const doctors = (featured.length ? featured : rawDoctors).slice(0, 3);

  return (
    <section className="py-20 bg-brand-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce} transition={{ duration: 0.5 }}
          className="text-center mb-12">
          <span className="brand-eyebrow">Meet Our Team</span>
          <h2 className="text-3xl sm:text-4xl font-bold text-brand-ink mt-2 gold-underline gold-underline-center"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Our Dedicated Doctors
          </h2>
          <p className="text-brand-body mt-5 max-w-xl mx-auto">
            Expert medical professionals committed to your wellbeing and healing
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer} initial="initial" whileInView="animate" viewport={viewportOnce}
          className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {doctors.map((doctor) => {
            const prefix = doctor.title_prefix ?? doctor.titlePrefix ?? 'Dr.';
            const imgUrl = doctor.image_url ?? doctor.imageUrl ?? '';
            const exp    = doctor.experience_years ?? doctor.experience ?? 0;
            const dept   = doctor.department ?? doctor.specialization ?? '';
            const langs  = doctor.languages ?? [];
            return (
              <motion.div key={doctor.id} variants={fadeInUp}
                className="bg-white rounded-2xl overflow-hidden shadow-brand hover:shadow-brand-lg hover:-translate-y-1 transition-all duration-300 group border-b-4 border-brand-yellow-400">
                <div className="relative h-64 overflow-hidden bg-brand-blue-50">
                  {imgUrl ? (
                    <Image src={imgUrl} alt={`${prefix} ${doctor.name}`}
                      fill className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-blue-700 to-brand-blue-600 text-white text-5xl font-bold" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{initials(doctor.name)}</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-blue-700/95 to-transparent" />
                  <div className="absolute top-3 right-3 flex gap-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 text-brand-yellow-500 fill-brand-yellow-400" />)}
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-bold text-xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                      {prefix} {doctor.name}
                    </h3>
                    <p className="text-brand-yellow-300 text-sm font-bold">{doctor.specialization}</p>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs px-2.5 py-1 bg-brand-blue-50 text-brand-ink rounded-full font-medium">{dept}</span>
                    <span className="text-brand-muted text-xs">{exp}+ yrs</span>
                  </div>
                  <p className="text-brand-body text-sm leading-relaxed mb-4 line-clamp-3">{doctor.bio}</p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {langs.slice(0, 3).map((l) => (
                      <span key={l} className="text-xs px-2 py-0.5 bg-brand-blue-50 text-brand-body rounded-full">{l}</span>
                    ))}
                  </div>
                  <Link href={`/doctors/${doctor.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
                    View Profile & Book <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={viewportOnce}
          transition={{ delay: 0.4 }} className="text-center mt-10">
          <Link href="/doctors"
            className="inline-flex items-center gap-2 border-2 border-brand-blue-600 text-brand-ink px-8 py-3 rounded-xl font-semibold hover:bg-brand-blue-600 hover:text-white transition-all">
            View All Doctors <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
