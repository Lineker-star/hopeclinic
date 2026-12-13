'use client';
import { Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { viewportOnce } from '@/lib/animations';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { useSection, Buttons, Paragraphs, bgUrl } from './HomeContent';

/** Last call to book. Content: Admin → Homepage → Book now. */
export default function CTABooking() {
  const sec = useSection('cta');
  const { emergency_phone } = useSiteInfo();
  return (
    <section className="relative py-24 bg-cover bg-center bg-brand-blue-600 text-white overflow-hidden" style={{ backgroundImage: bgUrl(sec.s('image')) }}>
      <div className="absolute inset-0 hero-overlay" />
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.6 }}>
          {sec.has('badge') && <span className="inline-block bg-brand-yellow-400 text-brand-ink text-sm font-bold px-4 py-1.5 rounded-full mb-6">{sec.t('badge')}</span>}
          <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{sec.t('title')}</h2>
          <div className="mb-8 max-w-2xl mx-auto space-y-3"><Paragraphs sec={sec} k="text" className="text-brand-blue-50 text-lg" /></div>
          <Buttons sec={sec} on="dark" className="justify-center mb-6" size="w-full sm:w-auto px-8 py-4 rounded-xl text-base hover:scale-105"
            after={sec.on('show_call') && (
              <a href={telHref(emergency_phone)} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand-blue-700/60 backdrop-blur-sm text-white border-2 border-white/60 px-8 py-4 rounded-xl font-bold text-base hover:bg-white/20 transition-all">
                <Phone className="w-5 h-5" /> <span>{sec.t('call')} {emergency_phone}</span>
              </a>
            )} />
          {sec.has('note') && <p className="text-brand-blue-50 text-xs mt-6">{sec.t('note')}</p>}
        </motion.div>
      </div>
    </section>
  );
}
