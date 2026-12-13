'use client';
import Image from '@/components/ui/SafeImage';
import { motion } from 'framer-motion';
import { fadeInLeft, fadeInRight, viewportOnce } from '@/lib/animations';
import { useSection, Buttons, Paragraphs, SmartLink } from './HomeContent';

export default function MercyWorksSection() {
  const sec = useSection('mercy');
  const logos = sec.list('logos').filter(x => x.has('image') || x.has('label'));
  return (
    <section className="py-16 pattern-blue text-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-10 items-center">

          <motion.div variants={fadeInLeft} initial="initial" whileInView="animate" viewport={viewportOnce}>
            {sec.has('eyebrow') && <span className="brand-kicker">{sec.t('eyebrow')}</span>}
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              {sec.t('title')}
            </h2>
            <p className="text-white font-semibold italic text-base mb-4">
              {sec.t('tagline')}
            </p>
            {sec.has('quote') && <blockquote className="border-l-4 border-brand-yellow-400 pl-4 mb-4 italic text-brand-blue-50 text-sm leading-relaxed">
              &ldquo;{sec.t('quote')}&rdquo;
            </blockquote>}
            <p className="text-white text-xs font-semibold mb-6">{sec.t('author')}</p>
            <div className="space-y-3 mb-8"><Paragraphs sec={sec} k="text" className="text-brand-blue-50 leading-relaxed text-sm" /></div>
            <Buttons sec={sec} on="dark" size="px-5 py-2.5 rounded-lg text-sm" />
          </motion.div>

          <motion.div variants={fadeInRight} initial="initial" whileInView="animate" viewport={viewportOnce}
            className="grid grid-cols-2 gap-4">
            {logos.map((x, i) => (
              <SmartLink key={i} href={x.s('href')}
                className="bg-white rounded-2xl p-4 shadow-lg flex flex-col items-center gap-3 hover:-translate-y-1 transition-transform">
                {x.has('image') && <span className="relative block w-16 h-16">
                  <Image src={x.s('image')} alt={x.s('label')} fill className="object-contain rounded" sizes="64px" />
                </span>}
                <span className="text-brand-ink text-xs text-center font-medium">{x.t('label')}</span>
              </SmartLink>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
