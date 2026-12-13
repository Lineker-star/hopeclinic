'use client';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { useSection, Buttons } from './HomeContent';
import { HeroAppButtons } from '@/components/app/InstallAppButton';


/** First screen. Texts, photos and buttons: Admin → Homepage → Welcome banner. */
export default function HeroSection() {
  const hero = useSection('hero');
  const info = useSiteInfo();
  const [current, setCurrent] = useState(0);
  const images = useMemo(() => hero.list('images').filter(x => x.on('on') && x.has('url')), [hero]);
  const active = current < images.length ? current : 0;
  const ms = Math.max(2, hero.n('seconds')) * 1000;

  useEffect(() => {
    if (images.length < 2) return;
    const t = setInterval(() => setCurrent((c) => (c + 1) % images.length), ms);
    return () => clearInterval(t);
  }, [images.length, ms]);

  return (
    <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
      {/* Background slideshow */}
      {images.map((img, i) => (
        <div key={`${img.s('url')}-${i}`} className="absolute inset-0 transition-opacity duration-[1500ms]"
          style={{ opacity: i === active ? 1 : 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.s('url')} style={{ objectPosition: img.s('focus') }} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover"
            loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} />
        </div>
      ))}

      {/* Bright blue veil over the photos, with a soft sunny glow and a rose blush */}
      <div className="absolute inset-0 hero-overlay" />
      <div className="absolute -top-48 -right-40 w-[28rem] h-[28rem] rounded-full bg-brand-yellow-300/40 blur-3xl mix-blend-screen" aria-hidden />
      <div className="absolute -bottom-40 -left-24 w-[26rem] h-[26rem] rounded-full bg-brand-rose-300/35 blur-3xl" aria-hidden />

      {/* Content */}
      <div className="relative z-10 text-center text-white px-4 sm:px-6 max-w-5xl mx-auto">
        {hero.has('badge') && <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-white text-brand-ink shadow-lg rounded-full px-4 py-1.5 text-sm font-bold mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-yellow-500 animate-pulse inline-block" />
          {hero.t('badge')}
        </motion.div>}

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 leading-tight"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          {hero.t('title')}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-base sm:text-lg md:text-xl text-brand-blue-50 mb-8 max-w-2xl mx-auto">
          {hero.t('subtitle')}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}>
          <Buttons sec={hero} on="dark" className="justify-center" size="w-full sm:w-auto px-8 py-3.5 rounded-xl text-base hover:scale-105" />
        </motion.div>

        {/* Get the app: Android download + install, right in the first screen */}
        {hero.on('show_app') && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.45 }}>
          <HeroAppButtons />
        </motion.div>}

        {hero.on('show_emergency') && <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8">
          <a href={telHref(info.emergency_phone)}
            className="inline-flex items-center gap-2 text-brand-blue-50 hover:text-white text-sm transition-colors">
            <span className="flex items-center gap-1.5 bg-brand-red-500 rounded-full px-4 py-1.5 shadow-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <Phone className="w-3 h-3 text-white" />
              <span className="text-white font-bold text-sm">{hero.t('emergency_label')} {info.emergency_phone}</span>
            </span>
          </a>
        </motion.div>}
      </div>

      {/* Slide dots */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex z-10">
        {images.length > 1 && images.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)} aria-label={`Show slide ${i + 1}`}
            className={`box-content p-2 bg-clip-content h-2 rounded-full transition-all ${i === active ? 'bg-brand-yellow-400 w-6' : 'bg-white/70 w-2'}`} />
        ))}
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-brand-blue-600">
        <ChevronDown className="w-4 h-4 animate-bounce" />
      </div>

      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" className="w-full">
          <path d="M0 80L1440 80L1440 40C1200 80 960 0 720 40C480 80 240 0 0 40V80Z" fill="var(--brand-white)" />
        </svg>
      </div>
    </section>
  );
}
