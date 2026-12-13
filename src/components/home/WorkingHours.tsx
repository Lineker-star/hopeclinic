'use client';
import Link from 'next/link';
import { Clock, AlertTriangle } from 'lucide-react';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { useSection, bgUrl } from './HomeContent';

export default function WorkingHours() {
  const info = useSiteInfo();
  const sec = useSection('hours');
  const regular = info.hours.filter(h => !h.emergency && !/closed/i.test(h.hours));
  const summary = regular.length ? `${regular[0].days.split(/[–-]/)[0].trim()} – ${regular[regular.length - 1].days.split(/[–-]/).pop()?.trim()}, ${regular[0].hours}` : '';

  return (
    <section className="relative py-20 overflow-hidden bg-brand-blue-600"
      style={{ backgroundImage: `linear-gradient(115deg, rgb(15 79 184 / .95), rgb(23 105 224 / .92)), ${bgUrl(sec.s('image'))}`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            {sec.has('eyebrow') && <span className="brand-kicker">{sec.t('eyebrow')}</span>}
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              {sec.t('title')}
            </h2>
            {summary && (
              <p className="text-brand-blue-50 mb-6">
                {sec.t('summary')} <strong className="text-white">{summary}</strong>
              </p>
            )}
            <div className="flex items-start gap-3 bg-white rounded-2xl p-4 shadow-lg">
              <AlertTriangle className="w-5 h-5 text-brand-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-brand-body text-sm">
                <strong className="text-brand-ink">{sec.t('emergency')}</strong>{' '}{sec.t('call')}{' '}
                <a href={telHref(info.emergency_phone)} className="font-bold text-brand-red-500 hover:underline">{info.emergency_phone}</a>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {info.hours.map(({ days, hours, emergency }) => (
              <div key={days}
                className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                  emergency ? 'bg-white shadow-lg' : 'bg-brand-blue-700/70 border border-white/25 hover:bg-brand-blue-700'
                }`}>
                <div className="flex items-center gap-3">
                  <Clock className={`w-4 h-4 ${emergency ? 'text-brand-red-500' : 'text-brand-yellow-400'}`} />
                  <span className={`font-medium text-sm ${emergency ? 'text-brand-ink' : 'text-white'}`}>{days}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-bold text-sm ${emergency ? 'text-brand-red-500' : /closed/i.test(hours) ? 'text-brand-blue-100' : 'text-brand-yellow-300'}`}>{hours}</span>
                  {!emergency && sec.has('book') && !/closed/i.test(hours) && (
                    <Link href="/booking" className="text-xs bg-brand-yellow-400 text-brand-ink font-bold px-2.5 py-1 rounded-md hover:bg-brand-yellow-500 transition-colors">
                      {sec.t('book')}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
