'use client';
import { useState } from 'react';
import Image from '@/components/ui/SafeImage';
import { ChevronLeft, ChevronRight, Star, Quote } from 'lucide-react';
import { motion } from 'framer-motion';
import { viewportOnce } from '@/lib/animations';
import { testimonials as seedTestimonials } from '@/data/testimonials';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { initials } from '@/lib/utils';

interface TestimonialRow {
  id: string;
  patient_name?: string; name?: string;
  patient_location?: string; location?: string;
  content?: string; text?: string;
  rating: number;
  image_url?: string; imageUrl?: string;
}

const seedFallback: TestimonialRow[] = seedTestimonials.map(t => ({
  id: t.id, name: t.name, location: t.location,
  text: t.text, rating: t.rating, imageUrl: t.imageUrl,
}));

export default function TestimonialsSection() {
  const { data: rows } = useSupabaseData<TestimonialRow>('testimonials', {
    filter: { is_active: true },
    orderBy: 'order_index',
    fallback: seedFallback,
    realtimeTable: 'testimonials',
  });

  const [current, setCurrent] = useState(0);
  const safe = current >= rows.length ? 0 : current;
  if (rows.length === 0) return null;
  const prev = () => setCurrent((c) => (c - 1 + rows.length) % rows.length);
  const next = () => setCurrent((c) => (c + 1) % rows.length);
  const row  = rows[safe];
  const t = {
    name:     row?.patient_name  ?? row?.name     ?? '',
    location: row?.patient_location ?? row?.location ?? '',
    text:     row?.content       ?? row?.text     ?? '',
    rating:   Math.min(5, Math.max(0, Math.round(Number(row?.rating ?? 5)) || 0)),
    imageUrl: row?.image_url     ?? row?.imageUrl ?? '',
  };

  return (
    <section className="py-20 brand-wash">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce} className="text-center mb-12">
          <span className="brand-eyebrow">Patient Stories</span>
          <h2 className="text-3xl sm:text-4xl font-bold text-brand-ink mt-2 gold-underline gold-underline-center"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            What Our Patients Say
          </h2>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white rounded-2xl shadow-brand-lg p-8 sm:p-10 relative border-t-4 border-brand-yellow-400">
            <Quote className="absolute top-6 left-6 w-10 h-10 text-brand-rose-300" />
            <div className="flex gap-1 mb-4 justify-center">
              {[...Array(t.rating)].map((_, i) => (
                <Star key={i} className="w-5 h-5 text-brand-yellow-500 fill-brand-yellow-400" />
              ))}
            </div>
            <p className="text-brand-body text-lg leading-relaxed text-center mb-6 italic">
              &ldquo;{t.text}&rdquo;
            </p>
            <div className="flex items-center justify-center gap-4">
              <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-brand-blue-600">
                {t.imageUrl
                  ? <Image src={t.imageUrl} alt={t.name} fill className="object-cover" sizes="56px" />
                  : <span className="absolute inset-0 flex items-center justify-center bg-brand-blue-700 text-white font-bold">{initials(t.name)}</span>}
              </div>
              <div>
                <p className="font-bold text-brand-ink">{t.name}</p>
                <p className="text-brand-muted text-sm">{t.location}</p>
              </div>
            </div>
          </motion.div>

          <div className="flex items-center justify-center gap-4 mt-6">
            <button onClick={prev} aria-label="Previous testimonial"
              className="w-10 h-10 rounded-full border-2 border-brand-blue-600 flex items-center justify-center text-brand-ink hover:bg-brand-blue-600 hover:text-white transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex">
              {rows.map((_, i) => (
                <button key={i} onClick={() => setCurrent(i)} aria-label={`Show testimonial ${i + 1}`}
                  className={`box-content p-2 bg-clip-content h-2 rounded-full transition-all ${i === safe ? 'bg-brand-blue-600 w-6' : 'bg-brand-blue-100 w-2'}`} />
              ))}
            </div>
            <button onClick={next} aria-label="Next testimonial"
              className="w-10 h-10 rounded-full border-2 border-brand-blue-600 flex items-center justify-center text-brand-ink hover:bg-brand-blue-600 hover:text-white transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
