'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronDown, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSettingsMap } from '@/hooks/useSiteSettings';
import { HeroAppButtons } from '@/components/app/InstallAppButton';


const DEFAULT_IMAGES = [
  '/images/site/hero-surgery.webp',
  '/images/site/hero-neonatal.webp',
  '/images/site/hero-ward-round.webp',
  '/images/site/hero-laboratory.webp',
  '/images/site/hero-dental.webp',
];

interface HeroState {
  badge:    string;
  title:    string;
  subtitle: string;
  cta1:     string;
  cta2:     string;
}

const DEFAULT_HERO: HeroState = {
  badge:    'CMFI Mercy Works — Hope Clinic Koumé',
  title:    'Quality Medical Care at Our Modern Clinic',
  subtitle: 'With our modern facilities and skilled medical staff, we provide quality care in a comfortable and healing environment.',
  cta1: 'Book Appointment',
  cta2: 'View Our Services',
};

function applyImages(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const active = (raw as Array<{ url: string; is_active: boolean; order_index: number }>)
    .filter(x => x.is_active)
    .sort((a, b) => a.order_index - b.order_index)
    .map(x => x.url)
    .filter(Boolean);
  return active.length > 0 ? active : null;
}

export default function HeroSection() {
  const [current, setCurrent] = useState(0);
  const [images,  setImages]  = useState<string[]>(DEFAULT_IMAGES);
  const [hero,    setHero]    = useState<HeroState>(DEFAULT_HERO);

  const { map } = useSettingsMap();
  useEffect(() => {
    const v = map.home_hero as Partial<HeroState> | undefined;
    if (v && typeof v === 'object') {
      setHero(prev => ({
        badge: v.badge || prev.badge, title: v.title || prev.title, subtitle: v.subtitle || prev.subtitle,
        cta1: v.cta1 || prev.cta1, cta2: v.cta2 || prev.cta2,
      }));
    }
    const imgs = applyImages(map.home_hero_images);
    if (imgs) { setImages(imgs); setCurrent(0); }
  }, [map]);

  useEffect(() => {
    const t = setInterval(() => setCurrent((c) => (c + 1) % images.length), 5500);
    return () => clearInterval(t);
  }, [images.length]);

  return (
    <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
      {/* Background slideshow */}
      {images.map((img, i) => (
        <div key={img} className="absolute inset-0 transition-opacity duration-[1500ms]"
          style={{ opacity: i === current ? 1 : 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover"
            loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} />
        </div>
      ))}

      {/* Bright blue veil over the photos, with a soft sunny glow and a rose blush */}
      <div className="absolute inset-0 hero-overlay" />
      <div className="absolute -top-48 -right-40 w-[28rem] h-[28rem] rounded-full bg-brand-yellow-300/40 blur-3xl mix-blend-screen" aria-hidden />
      <div className="absolute -bottom-40 -left-24 w-[26rem] h-[26rem] rounded-full bg-brand-rose-300/35 blur-3xl" aria-hidden />

      {/* Content */}
      <div className="relative z-10 text-center text-white px-4 sm:px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-white text-brand-ink shadow-lg rounded-full px-4 py-1.5 text-sm font-bold mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-yellow-500 animate-pulse inline-block" />
          {hero.badge}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 leading-tight"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          {hero.title}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-base sm:text-lg md:text-xl text-brand-blue-50 mb-8 max-w-2xl mx-auto">
          {hero.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/booking"
            className="bg-brand-yellow-400 text-brand-ink px-8 py-3.5 rounded-xl font-bold text-base hover:bg-brand-yellow-500 transition-all shadow-lg hover:scale-105 inline-flex items-center justify-center gap-2">
            {hero.cta1}
          </Link>
          <Link href="/services"
            className="bg-white text-brand-blue-700 shadow-lg px-8 py-3.5 rounded-xl font-semibold text-base hover:bg-brand-blue-50 hover:scale-105 transition-all inline-flex items-center justify-center gap-2">
            {hero.cta2}
          </Link>
        </motion.div>

        {/* Get the app: Android download + install, right in the first screen */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.45 }}>
          <HeroAppButtons />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8">
          <a href="tel:+237650441422"
            className="inline-flex items-center gap-2 text-brand-blue-50 hover:text-white text-sm transition-colors">
            <span className="flex items-center gap-1.5 bg-brand-red-500 rounded-full px-4 py-1.5 shadow-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <Phone className="w-3 h-3 text-white" />
              <span className="text-white font-bold text-sm">Emergency 24/7: +237 650 441 422</span>
            </span>
          </a>
        </motion.div>
      </div>

      {/* Slide dots */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex z-10">
        {images.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)} aria-label={`Show slide ${i + 1}`}
            className={`box-content p-2 bg-clip-content h-2 rounded-full transition-all ${i === current ? 'bg-brand-yellow-400 w-6' : 'bg-white/70 w-2'}`} />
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
