'use client';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { Phone, Mail, MapPin, MessageCircle, Heart, ExternalLink, Navigation, Smartphone, ChevronRight } from 'lucide-react';
import { useInstallAction } from '@/components/app/InstallAppButton';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { useSection, SmartLink, type Sec } from '@/components/home/HomeContent';
import { telHref, waHref } from '@/lib/site-settings';

const links = (sec: Sec, k: string) => sec.list(k).filter(l => l.has('label')).map((l, i) => ({ key: i, href: l.s('href'), label: l.t('label') }));

/** Texts and links: Admin → Homepage → Footer. Address, phones and hours: Admin → Settings. */
export default function Footer() {
  const info = useSiteInfo();
  const sec = useSection('footer');
  return (
    <footer className="relative brand-band text-white">
      <div className="h-1 bg-[linear-gradient(90deg,var(--brand-yellow-400),var(--brand-rose-300),var(--brand-yellow-400))]" aria-hidden />
      <MobileFooter />
      <div className="hidden md:block">
      {/* Partner strip */}
      <div className="border-b border-white/10 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-6 text-sm text-brand-blue-50">
          {sec.has('strip_intro') && <span>{sec.t('strip_intro')}</span>}
          {links(sec, 'strip_links').map(l => (
            <span key={l.key} className="contents">
              <SmartLink href={l.href} className="text-white hover:text-brand-yellow-300 underline underline-offset-4 decoration-brand-yellow-400 transition-colors flex items-center gap-1 font-semibold">
                {l.label} <ExternalLink className="w-3 h-3" />
              </SmartLink>
              <span>•</span>
            </span>
          ))}
          <span className="text-brand-blue-50">{sec.t('strip_text')}</span>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Col 1: Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white p-1 flex-shrink-0">
                <Image src={sec.s('logo')} alt="Hope Clinic Koumé"
                  fill className="object-contain" sizes="48px" />
              </div>
              <div>
                <div className="font-bold text-white text-base"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {sec.t('name')}
                </div>
                <div className="text-white text-xs font-semibold tracking-wider">{sec.t('subname')}</div>
              </div>
            </div>
            <p className="text-brand-blue-50 text-sm mb-5 leading-relaxed">
              {sec.t('text')}
            </p>
            <div className="flex gap-3">
              {[
                { href: info.facebook_url, icon: FaFacebookF, label: 'Facebook' },
                { href: info.instagram_url, icon: FaInstagram, label: 'Instagram' },
                { href: waHref(info.whatsapp), icon: MessageCircle, label: 'WhatsApp' },
              ].map(({ href, icon: Icon, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-brand-yellow-400 hover:text-brand-ink transition-all">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-brand-yellow-400">
              {sec.t('links_title')}
            </h3>
            <ul className="space-y-2">
              {links(sec, 'links').map(({ key, href, label }) => (
                <li key={key}>
                  <SmartLink href={href}
                    className="text-brand-blue-50 hover:text-brand-yellow-300 text-sm transition-colors flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-brand-yellow-400 inline-block flex-shrink-0" />
                    {label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Services */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-brand-yellow-400">
              {sec.t('services_title')}
            </h3>
            <ul className="space-y-2">
              {links(sec, 'services').map(({ key, href, label }) => (
                <li key={key}>
                  <SmartLink href={href}
                    className="text-brand-blue-50 hover:text-brand-yellow-300 text-sm transition-colors flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-brand-rose-300 inline-block flex-shrink-0" />
                    {label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider pb-2 border-b border-brand-yellow-400">
              {sec.t('contact_title')}
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-yellow-400 flex-shrink-0 mt-0.5" />
                <p className="text-brand-blue-50 text-sm">{info.address_lines.slice(1).map((l, i) => <span key={i} className="block">{l}</span>)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-yellow-400 flex-shrink-0" />
                <div>
                  {info.phones.slice(0, 3).map(p => (
                    <a key={p.number} href={telHref(p.number)} className="text-brand-blue-50 hover:text-brand-yellow-300 text-sm transition-colors block">{p.number}</a>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-yellow-400 flex-shrink-0" />
                <a href={`mailto:${info.email}`} className="text-brand-blue-50 hover:text-brand-yellow-300 text-sm transition-colors">{info.email}</a>
              </div>

              <div className="mt-4 p-3 bg-brand-blue-700/80 rounded-lg border border-white/25">
                <p className="text-brand-yellow-300 text-xs font-bold mb-1.5 uppercase tracking-wide">{sec.t('hours_title')}</p>
                {info.hours.filter(h => !h.emergency).map(h => (
                  <p key={h.days} className="text-brand-blue-50 text-xs">{h.days}: {h.hours}</p>
                ))}
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-red-500 px-2.5 py-1 text-white text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse inline-block" />
                  Emergency: 24/7 — {info.emergency_phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-brand-blue-50">
          <p>© {new Date().getFullYear()} {sec.t('copyright')} · <Link href="/privacy" className="hover:text-brand-yellow-300 underline-offset-2 hover:underline">Privacy policy</Link></p>
          {(sec.has('made_before') || sec.has('made_after')) && <div className="flex items-center gap-1">
            <span>{sec.t('made_before')}</span>
            <Heart className="w-3 h-3 text-brand-rose-300 fill-brand-rose-300 mx-0.5" />
            <span>{sec.t('made_after')}</span>
          </div>}
        </div>
      </div>
      </div>
    </footer>
  );
}

/** Phones: a compact, app-like footer instead of the four-column website footer. */
function MobileFooter() {
  const info = useSiteInfo();
  const sec = useSection('footer');
  const { t, run, hidden } = useInstallAction();
  const actions = [
    { href: telHref(info.emergency_phone), label: 'Call', icon: Phone, cls: 'bg-brand-red-500' },
    { href: waHref(info.whatsapp), label: 'WhatsApp', icon: MessageCircle, cls: 'bg-[#128C4B]', ext: true },
    { href: `https://www.google.com/maps/dir/?api=1&destination=${info.map_lat},${info.map_lng}`, label: 'Directions', icon: Navigation, cls: 'bg-brand-blue-700', ext: true },
    { href: `mailto:${info.email}`, label: 'Email', icon: Mail, cls: 'bg-brand-blue-700' },
  ];
  return (
    <div className="md:hidden px-4 pt-6 pb-24">
      {!hidden && (
        <button type="button" onClick={run} className="w-full flex items-center gap-3 bg-white text-brand-ink rounded-2xl p-3 text-left shadow-lg active:scale-[0.99] transition">
          <span className="w-11 h-11 rounded-xl bg-brand-yellow-400 flex items-center justify-center shrink-0"><Smartphone className="w-5 h-5 text-brand-ink" /></span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-sm">{t.getApp}</span>
            <span className="block text-xs text-brand-body truncate">{t.promoPoints[1]}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-brand-muted" />
        </button>
      )}

      <div className="mt-5 grid grid-cols-4 gap-2">
        {actions.map(a => (
          <a key={a.label} href={a.href} {...(a.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="flex flex-col items-center gap-1.5 text-[11px] font-semibold text-brand-blue-50">
            <span className={`w-12 h-12 rounded-2xl flex items-center justify-center ${a.cls}`}><a.icon className="w-5 h-5" /></span>
            {a.label}
          </a>
        ))}
      </div>

      <nav aria-label="Footer" className="mt-6 grid grid-cols-2 gap-2">
        {links(sec, 'mobile').map(l => (
          <SmartLink key={l.key} href={l.href} className="flex items-center justify-between bg-brand-blue-700/70 border border-white/25 rounded-xl px-3 py-2.5 text-sm text-brand-blue-50 active:bg-brand-blue-700">
            {l.label} <ChevronRight className="w-4 h-4 text-brand-yellow-300" />
          </SmartLink>
        ))}
      </nav>

      <div className="mt-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative w-9 h-9 rounded-lg overflow-hidden bg-white p-0.5 shrink-0">
            <Image src={sec.s('logo')} alt="" fill className="object-contain" sizes="36px" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold truncate">Hope Clinic Koumé</span>
            <span className="block text-[11px] text-white font-semibold">Emergency 24/7 · {info.emergency_phone}</span>
          </span>
        </div>
        <div className="flex gap-2 shrink-0">
          <a href={info.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><FaFacebookF className="w-4 h-4" /></a>
          <a href={info.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><FaInstagram className="w-4 h-4" /></a>
        </div>
      </div>
      <p className="mt-5 text-center text-[11px] text-brand-blue-50">
        © {new Date().getFullYear()} Hope Clinic Koumé — CMFI Mercy Works · <Link href="/privacy" className="underline underline-offset-2">Privacy</Link>
      </p>
    </div>
  );
}
