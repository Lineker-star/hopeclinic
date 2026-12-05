'use client';
import { Phone, MessageCircle, Mail } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';
import InstallAppButton from '@/components/app/InstallAppButton';

export default function TopBar() {
  const info = useSiteInfo();
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-[#081525] text-white text-sm h-9 px-4 flex items-center">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#C8102E] animate-pulse inline-block flex-shrink-0" />
          <Phone className="w-3.5 h-3.5 text-[#D4A017] flex-shrink-0" />
          <span className="font-semibold text-white/80 hidden sm:inline">Emergency 24/7:</span>
          <a href={telHref(info.emergency_phone)} className="hover:text-[#D4A017] font-bold transition-colors whitespace-nowrap">
            {info.emergency_phone}
          </a>
          <a href={`mailto:${info.email}`} className="hidden lg:inline-flex items-center gap-1.5 ml-4 text-white/60 hover:text-[#D4A017] transition-colors">
            <Mail className="w-3.5 h-3.5" /> {info.email}
          </a>
        </div>
        <div className="flex items-center gap-3">
          <InstallAppButton variant="topbar" />
          <a href={info.facebook_url} target="_blank" rel="noopener noreferrer" className="hover:text-[#D4A017] transition-colors" aria-label="Facebook">
            <FaFacebookF className="w-3.5 h-3.5" />
          </a>
          <a href={info.instagram_url} target="_blank" rel="noopener noreferrer" className="hover:text-[#D4A017] transition-colors" aria-label="Instagram">
            <FaInstagram className="w-3.5 h-3.5" />
          </a>
          <a href={waHref(info.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-[#D4A017] transition-colors" aria-label="WhatsApp">
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
