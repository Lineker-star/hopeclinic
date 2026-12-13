'use client';
import Image from '@/components/ui/SafeImage';
import { motion } from 'framer-motion';
import { fadeInLeft, fadeInRight, staggerContainer, viewportOnce } from '@/lib/animations';
import { useSection, Buttons, Paragraphs, ICON_MAP } from './HomeContent';

/** Presentation of the clinic. Content: Admin → Homepage → Welcome. */
export default function WelcomeSection() {
  const sec = useSection('welcome');
  return (
    <section className="py-20 bg-surface-soft overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">

          {/* Image */}
          <motion.div
            variants={fadeInLeft} initial="initial" whileInView="animate" viewport={viewportOnce}
            className="relative">
            <div className="relative h-[480px] rounded-2xl overflow-hidden shadow-2xl">
              <Image
                src={sec.s('image')}
                alt={sec.s('image_alt')}
                fill className="object-cover" style={{ objectPosition: sec.s('focus') }} sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-blue-600/30 to-transparent" />
            </div>
            {(sec.has('card_title') || sec.has('card_text')) && <div className="absolute -bottom-5 -right-5 bg-white rounded-xl shadow-xl p-4 border-l-4 border-brand-yellow-400">
              <p className="text-brand-ink font-bold text-2xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{sec.t('card_title')}</p>
              <p className="text-brand-body text-xs font-medium">{sec.t('card_text')}</p>
            </div>}
            <div className="absolute -top-4 -left-4 w-20 h-20 rounded-full bg-brand-yellow-400/60 border-4 border-white" />
          </motion.div>

          {/* Text */}
          <motion.div
            variants={fadeInRight} initial="initial" whileInView="animate" viewport={viewportOnce}>
            {sec.has('eyebrow') && <span className="brand-eyebrow">{sec.t('eyebrow')}</span>}
            <h2 className="text-3xl sm:text-4xl font-bold text-brand-ink mt-2 mb-1 gold-underline"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              {sec.t('title')}
            </h2>
            {sec.has('tagline') && <p className="text-brand-blue-600 font-semibold mt-4 mb-4 italic text-base">{sec.t('tagline')}</p>}
            <div className="space-y-4 mt-4 mb-6"><Paragraphs sec={sec} k="text" className="text-brand-body leading-relaxed" /></div>

            <motion.div
              variants={staggerContainer} initial="initial" whileInView="animate" viewport={viewportOnce}
              className="grid grid-cols-2 gap-3 mb-8">
              {sec.list('items').filter(x => x.has('label')).map((x, i) => {
                const Icon = ICON_MAP[x.s('icon') as keyof typeof ICON_MAP];
                return (
                <motion.div key={i} variants={fadeInLeft}
                  className="flex items-center gap-2.5 bg-white rounded-lg p-3 shadow-sm border border-brand-blue-100">
                  {Icon && <div className="w-8 h-8 rounded-full bg-brand-rose-100 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-brand-blue-700" />
                  </div>}
                  <span className="text-brand-ink text-sm font-medium">{x.t('label')}</span>
                </motion.div>
                );
              })}
            </motion.div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Buttons sec={sec} size="px-6 py-3 rounded-lg" />
              {sec.has('signature') && <p className="text-brand-muted text-sm italic">{sec.t('signature')}</p>}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
