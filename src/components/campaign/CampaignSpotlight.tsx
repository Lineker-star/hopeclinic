'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CalendarDays, MapPin, ArrowRight, Stethoscope } from 'lucide-react';
import Image from '@/components/ui/SafeImage';
import { useCampaign } from '@/hooks/useSiteSettings';
import { campaignStatus } from '@/lib/site-settings';
import { viewportOnce } from '@/lib/animations';
import { useHome, useSection } from '@/components/home/HomeContent';

/** Inline homepage section mirroring the campaign pop-up (managed in the CMS). */
export default function CampaignSpotlight() {
  const { campaign: c } = useCampaign();
  const sec = useSection('campaign');
  const { editing } = useHome();
  const status = campaignStatus(c);
  if (!status.live) return editing ? <p className="bg-brand-blue-50 text-brand-body text-center text-sm py-6 px-4">Health campaign: hidden for visitors now, because no campaign is running. Change its dates in Website Content → Main Campaign.</p> : null;

  const fmt = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <section className="relative py-14 overflow-hidden bg-gradient-to-br from-brand-blue-700 via-brand-blue-700 to-brand-blue-600 text-white">
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-yellow-400/20 blur-3xl mix-blend-screen" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-[220px_1fr] lg:grid-cols-[260px_1fr] gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, rotate: -6, y: 20 }} whileInView={{ opacity: 1, rotate: -3, y: 0 }} viewport={viewportOnce}
          transition={{ type: 'spring', stiffness: 120, damping: 16 }}
          className="relative mx-auto w-48 md:w-full aspect-[1414/2000] rounded-2xl overflow-hidden ring-4 ring-white shadow-2xl bg-white"
        >
          <Image src={c.flyer_url} alt={`${c.title} ${c.title_accent}`} fill sizes="260px" className="object-cover" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.5 }}>
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-yellow-400 text-brand-ink px-3 py-1 text-xs font-bold uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-brand-rose-500 animate-pulse" />
            {status.phase === 'upcoming' ? `Starts in ${status.daysToStart} day${status.daysToStart === 1 ? '' : 's'}` : status.daysLeft === 1 ? 'Last day — today!' : `Ongoing · ${status.daysLeft} days left`}
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black uppercase leading-none">
            {c.title} <span className="text-brand-yellow-300">{c.title_accent}</span>
          </h2>
          <p className="mt-2 text-brand-blue-50 font-semibold">{sec.t('theme_label')} <span className="text-brand-rose-100">{c.theme}</span> <span className="text-brand-blue-50 italic">— {c.theme_translation}</span></p>

          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-xl bg-brand-blue-700 border border-white/15 px-3 py-2">
              <CalendarDays className="h-4 w-4 text-brand-yellow-300" /> {fmt(c.start_date)} – {fmt(c.end_date)}
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-brand-blue-700 border border-white/15 px-3 py-2">
              <MapPin className="h-4 w-4 text-brand-yellow-300" /> {c.location}
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-brand-blue-700 border border-brand-yellow-400/60 px-3 py-2 font-semibold">
              <Stethoscope className="h-4 w-4 text-brand-yellow-300" /> {c.highlight} {c.highlight_accent}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {c.services.slice(0, 8).map(s => (
              <span key={s} className="rounded-full bg-brand-blue-700 px-3 py-1 text-xs font-medium text-brand-blue-50">{s}</span>
            ))}
            {c.services.length > 8 && <span className="rounded-full bg-brand-yellow-400 px-3 py-1 text-xs font-bold text-brand-ink">+{c.services.length - 8} more</span>}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={c.cta_url || '/booking'} className="inline-flex items-center gap-2 rounded-xl bg-brand-yellow-400 px-6 py-3 font-extrabold text-brand-ink hover:bg-brand-yellow-300 transition-colors shadow-lg">
              {c.cta_label} <ArrowRight className="h-5 w-5" />
            </Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event('hc:open-campaign'))}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 font-semibold hover:bg-white/10 transition-colors">
              {sec.t('details_label')}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
