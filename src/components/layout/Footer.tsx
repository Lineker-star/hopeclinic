'use client';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { Phone, Mail, MapPin, MessageCircle, Heart, ExternalLink, Navigation, Smartphone, ChevronRight } from 'lucide-react';
import { useInstallAction } from '@/components/app/InstallAppButton';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';

const quickLinks = [
  { href: '/',                     label: 'Home' },
  { href: '/about',                label: 'About Us' },
  { href: '/services',             label: 'Services' },
  { href: '/doctors',              label: 'Our Doctors' },
  { href: '/staff',                label: 'Our Staff' },
  { href: '/hope-clinics-network', label: 'Our Network' },
  { href: '/gallery',              label: 'Gallery' },
  { href: '/blog',                 label: 'Blog' },
  { href: '/contact',              label: 'Contact' },
  { href: '/booking',              label: 'Book Appointment' },
  { href: '/dashboard',            label: 'Track My Appointment' },
  { href: '/my-appointments',      label: 'My Appointments' },
  { href: '/app',                  label: '📱 Download the App' },
];

const servicesList = [
  { label: 'Emergency Care', slug: 'emergency' }, { label: 'Intensive Care Unit', slug: 'icu' },
  { label: 'Surgical Procedures', slug: 'surgery' }, { label: 'Pediatrics', slug: 'pediatrics' },
  { label: 'Maternity & Midwifery', slug: 'maternity' }, { label: 'Cardiology', slug: 'cardiology' },
  { label: 'Gynecology & Obstetrics', slug: 'gynecology' }, { label: 'Laboratory & Diagnostics', slug: 'laboratory' },
  { label: 'Dental Care', slug: 'dental' }, { label: 'Hope Spiritual Clinic', slug: 'spiritual' },
  { label: 'Hope Mobile Clinic', slug: 'mobile' },
];

export default function Footer() {
  const info = useSiteInfo();
  return (
    <footer className="bg-[#0F2347] text-white">
      <MobileFooter />
      <div className="hidden md:block">
      {/* Partner strip */}
      <div className="border-b border-white/10 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-6 text-sm text-white/60">
          <span>Part of the</span>
          <a href="https://www.mercyworks.site" target="_blank" rel="noopener noreferrer"
            className="text-[#D4A017] hover:text-[#F5C842] transition-colors flex items-center gap-1 font-semibold">
            Mercy Works Department <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a href="https://www.ztffoundation.org" target="_blank" rel="noopener noreferrer"
            className="text-[#D4A017] hover:text-[#F5C842] transition-colors flex items-center gap-1 font-semibold">
            ZTF Foundation <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <span className="text-white/50">CMFI — Christian Missionary Fellowship International</span>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Col 1: Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white p-1 flex-shrink-0">
                <Image src="/images/Hope_Clinic_logo.jpg" alt="Hope Clinic Koumé"
                  fill className="object-contain" sizes="48px" />
              </div>
              <div>
                <div className="font-bold text-white text-base"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  HOPE CLINIC KOUMÉ
                </div>
                <div className="text-[#D4A017] text-xs font-semibold tracking-wider">CMFI MERCY WORKS</div>
              </div>
            </div>
            <p className="text-white/60 text-sm mb-5 leading-relaxed">
              Healthcare for Everyone — Healing Body, Mind &amp; Spirit.
              A Christian Healing Ministry in the Heart of Cameroon.
            </p>
            <div className="flex gap-3">
              {[
                { href: info.facebook_url, icon: FaFacebookF, label: 'Facebook' },
                { href: info.instagram_url, icon: FaInstagram, label: 'Instagram' },
                { href: waHref(info.whatsapp), icon: MessageCircle, label: 'WhatsApp' },
              ].map(({ href, icon: Icon, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#D4A017] hover:text-[#1B3A6B] transition-all">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-[#D4A017]/40">
              Quick Links
            </h3>
            <ul className="space-y-2">
              {quickLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href}
                    className="text-white/60 hover:text-[#D4A017] text-sm transition-colors flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-[#D4A017] inline-block flex-shrink-0" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Services */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-[#D4A017]/40">
              Our Services
            </h3>
            <ul className="space-y-2">
              {servicesList.map(({ label, slug }) => (
                <li key={slug}>
                  <Link href={`/services#${slug}`}
                    className="text-white/60 hover:text-[#D4A017] text-sm transition-colors flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-white/30 inline-block flex-shrink-0" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-[#D4A017]/40">
              Contact
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4A017] flex-shrink-0 mt-0.5" />
                <p className="text-white/60 text-sm">{info.address_lines.slice(1).map((l, i) => <span key={i} className="block">{l}</span>)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D4A017] flex-shrink-0" />
                <div>
                  {info.phones.slice(0, 3).map(p => (
                    <a key={p.number} href={telHref(p.number)} className="text-white/60 hover:text-[#D4A017] text-sm transition-colors block">{p.number}</a>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D4A017] flex-shrink-0" />
                <a href={`mailto:${info.email}`} className="text-white/60 hover:text-[#D4A017] text-sm transition-colors">{info.email}</a>
              </div>

              <div className="mt-4 p-3 bg-white/5 rounded-lg border border-white/10">
                <p className="text-[#D4A017] text-xs font-semibold mb-1.5 uppercase tracking-wide">Working Hours</p>
                {info.hours.filter(h => !h.emergency).map(h => (
                  <p key={h.days} className="text-white/50 text-xs">{h.days}: {h.hours}</p>
                ))}
                <p className="text-[#C8102E] text-xs font-semibold mt-1.5 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E] animate-pulse inline-block" />
                  Emergency: 24/7 — {info.emergency_phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/40">
          <p>© {new Date().getFullYear()} Hope Clinic Koumé — CMFI Mercy Works. All rights reserved. · <Link href="/privacy" className="hover:text-[#D4A017] underline-offset-2 hover:underline">Privacy policy</Link></p>
          <div className="flex items-center gap-1">
            <span>Made with</span>
            <Heart className="w-3 h-3 text-[#C8102E] mx-0.5" />
            <span>for Africa</span>
          </div>
        </div>
      </div>
      </div>
    </footer>
  );
}

const mobileLinks = [
  { href: '/services', label: 'Services' }, { href: '/doctors', label: 'Doctors' },
  { href: '/booking', label: 'Book a visit' }, { href: '/dashboard', label: 'Track a booking' },
  { href: '/my-appointments', label: 'My appointments' }, { href: '/about', label: 'About us' },
  { href: '/blog', label: 'News' }, { href: '/contact', label: 'Contact' },
];

/** Phones: a compact, app-like footer instead of the four-column website footer. */
function MobileFooter() {
  const info = useSiteInfo();
  const { t, run, hidden } = useInstallAction();
  const actions = [
    { href: telHref(info.emergency_phone), label: 'Call', icon: Phone, cls: 'bg-[#C8102E]' },
    { href: waHref(info.whatsapp), label: 'WhatsApp', icon: MessageCircle, cls: 'bg-[#128C4B]', ext: true },
    { href: `https://www.google.com/maps/dir/?api=1&destination=${info.map_lat},${info.map_lng}`, label: 'Directions', icon: Navigation, cls: 'bg-[#1B5FBF]', ext: true },
    { href: `mailto:${info.email}`, label: 'Email', icon: Mail, cls: 'bg-white/15' },
  ];
  return (
    <div className="md:hidden px-4 pt-6 pb-24">
      {!hidden && (
        <button type="button" onClick={run} className="w-full flex items-center gap-3 bg-white text-[#0F2340] rounded-2xl p-3 text-left shadow-lg active:scale-[0.99] transition">
          <span className="w-11 h-11 rounded-xl bg-[#FDE8EB] flex items-center justify-center shrink-0"><Smartphone className="w-5 h-5 text-[#C8102E]" /></span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-sm">{t.getApp}</span>
            <span className="block text-xs text-[#4A5568] truncate">{t.promoPoints[1]}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-[#8896B3]" />
        </button>
      )}

      <div className="mt-5 grid grid-cols-4 gap-2">
        {actions.map(a => (
          <a key={a.label} href={a.href} {...(a.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="flex flex-col items-center gap-1.5 text-[11px] font-semibold text-white/85">
            <span className={`w-12 h-12 rounded-2xl flex items-center justify-center ${a.cls}`}><a.icon className="w-5 h-5" /></span>
            {a.label}
          </a>
        ))}
      </div>

      <nav aria-label="Footer" className="mt-6 grid grid-cols-2 gap-2">
        {mobileLinks.map(l => (
          <Link key={l.href} href={l.href} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white/85 active:bg-white/10">
            {l.label} <ChevronRight className="w-4 h-4 text-white/40" />
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative w-9 h-9 rounded-lg overflow-hidden bg-white p-0.5 shrink-0">
            <Image src="/images/Hope_Clinic_logo.jpg" alt="" fill className="object-contain" sizes="36px" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold truncate">Hope Clinic Koumé</span>
            <span className="block text-[11px] text-[#D4A017] font-semibold">Emergency 24/7 · {info.emergency_phone}</span>
          </span>
        </div>
        <div className="flex gap-2 shrink-0">
          <a href={info.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><FaFacebookF className="w-4 h-4" /></a>
          <a href={info.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><FaInstagram className="w-4 h-4" /></a>
        </div>
      </div>
      <p className="mt-5 text-center text-[11px] text-white/40">
        © {new Date().getFullYear()} Hope Clinic Koumé — CMFI Mercy Works · <Link href="/privacy" className="underline underline-offset-2">Privacy</Link>
      </p>
    </div>
  );
}
