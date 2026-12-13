'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { fadeInUp, staggerContainer, viewportOnce } from '@/lib/animations';
import { parseFigure } from '@/lib/home-content';
import { useSection } from './HomeContent';

function Counter({ target, before, suffix }: { target: number; before: string; suffix: string }) {
  const [count, setCount]   = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting && !started) setStarted(true); },
      { threshold: 0.5 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let v = 0;
    const step = target / 60;
    const t = setInterval(() => {
      v += step;
      if (v >= target) { setCount(target); clearInterval(t); }
      else setCount(Math.floor(v));
    }, 20);
    return () => clearInterval(t);
  }, [started, target]);

  return <span ref={ref}>{before}{count.toLocaleString()}{suffix}</span>;
}

export default function StatsSection() {
  const sec = useSection('stats');
  const stats = sec.list('items').filter(x => x.has('value') || x.has('label'));
  return (
    <section className="brand-band text-white py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{ duration: 0.5 }}
          className="text-center mb-8">
          {sec.has('kicker') && <p className="brand-kicker">{sec.t('kicker')}</p>}
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {sec.t('title')}
          </h2>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={viewportOnce}
          className="flex flex-wrap justify-center gap-y-6 text-center *:w-1/2 sm:*:w-1/3 lg:*:w-1/6 *:px-3">
          {stats.map((x, i) => {
            const f = parseFigure(x.s('value'));
            return (
            <motion.div key={i} variants={fadeInUp} className="group">
              <div className="text-3xl sm:text-4xl font-bold text-white mb-1 group-hover:text-brand-yellow-300 transition-colors"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                {f ? <Counter target={f.n} before={f.before} suffix={f.after} /> : x.s('value')}
              </div>
              <p className="text-brand-blue-50 text-xs font-medium leading-tight">{x.t('label')}</p>
              <div className="w-8 h-1 rounded-full bg-brand-yellow-400 mx-auto mt-2" />
            </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
