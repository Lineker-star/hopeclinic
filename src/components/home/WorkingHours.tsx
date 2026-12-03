'use client';
import Link from 'next/link';
import { Clock, AlertTriangle } from 'lucide-react';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';

export default function WorkingHours() {
  const info = useSiteInfo();
  const regular = info.hours.filter(h => !h.emergency && !/closed/i.test(h.hours));
  const summary = regular.length ? `${regular[0].days.split(/[–-]/)[0].trim()} – ${regular[regular.length - 1].days.split(/[–-]/).pop()?.trim()}, ${regular[0].hours}` : '';

  return (
    <section className="relative py-20 overflow-hidden bg-[#0F2340]"
      style={{ backgroundImage: "linear-gradient(rgba(15,35,64,.92), rgba(15,35,64,.92)), url('/images/site/page-contact.webp')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-[#D4A017] font-semibold text-sm uppercase tracking-widest">Opening Times</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              Working Hours
            </h2>
            {summary && (
              <p className="text-white/75 mb-6">
                Onsite consultations: <strong className="text-[#D4A017]">{summary}</strong>
              </p>
            )}
            <div className="flex items-start gap-3 bg-[#C8102E]/15 border border-[#C8102E]/40 rounded-xl p-4">
              <AlertTriangle className="w-5 h-5 text-[#C8102E] flex-shrink-0 mt-0.5" />
              <p className="text-white/85 text-sm">
                <strong className="text-white">Emergency services available 24/7</strong>{' '}— Call{' '}
                <a href={telHref(info.emergency_phone)} className="font-bold text-[#F5C842] hover:underline">{info.emergency_phone}</a>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {info.hours.map(({ days, hours, emergency }) => (
              <div key={days}
                className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                  emergency ? 'bg-[#C8102E]/15 border border-[#C8102E]/40' : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}>
                <div className="flex items-center gap-3">
                  <Clock className={`w-4 h-4 ${emergency ? 'text-[#C8102E]' : 'text-[#D4A017]'}`} />
                  <span className="text-white font-medium text-sm">{days}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-bold text-sm ${emergency ? 'text-[#ff6b81]' : /closed/i.test(hours) ? 'text-white/40' : 'text-[#D4A017]'}`}>{hours}</span>
                  {!emergency && !/closed/i.test(hours) && (
                    <Link href="/booking" className="text-xs bg-[#D4A017] text-[#0F2340] font-bold px-2.5 py-1 rounded-md hover:bg-[#F5C842] transition-colors">
                      Book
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
