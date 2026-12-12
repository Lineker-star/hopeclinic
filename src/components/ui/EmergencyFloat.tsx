'use client';
import { useState } from 'react';
import { Phone, X, MessageCircle } from 'lucide-react';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';

export default function EmergencyFloat() {
  const [expanded, setExpanded] = useState(false);
  const info = useSiteInfo();
  const wa = waHref(info.whatsapp, 'Emergency - I need medical help at Hope Clinic Koumé');

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {expanded && (
        <>
          <a href={wa} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 bg-success text-success-ink px-4 py-2.5 rounded-full shadow-lg font-semibold text-sm hover:brightness-105 transition-all">
            <MessageCircle className="w-4 h-4" /> WhatsApp Emergency
          </a>
          <a href={telHref(info.emergency_phone)}
            className="flex items-center gap-2 bg-brand-red-500 text-white px-4 py-2.5 rounded-full shadow-lg font-semibold text-sm hover:bg-brand-red-600 transition-all">
            <Phone className="w-4 h-4" /> {info.emergency_phone}
          </a>
        </>
      )}
      <div className="relative">
        <button
          onClick={() => setExpanded(e => !e)}
          className={`relative z-10 w-14 h-14 rounded-full shadow-xl flex items-center justify-center hover:scale-110 transition-all ${expanded ? 'bg-brand-blue-600' : 'bg-brand-red-500'}`}
          aria-label={expanded ? 'Close emergency contacts' : 'Emergency contacts'}
          aria-expanded={expanded}
        >
          {expanded ? <X className="w-6 h-6 text-white" /> : <Phone className="w-6 h-6 text-white" />}
        </button>
        {!expanded && <span className="absolute inset-0 rounded-full bg-brand-red-500/30 animate-ping" aria-hidden />}
      </div>
    </div>
  );
}
