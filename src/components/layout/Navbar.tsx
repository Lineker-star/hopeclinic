'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, Globe, ChevronDown, Search as SearchIcon } from 'lucide-react';
import { routing } from '@/i18n/routing';
import InstallAppButton from '@/components/app/InstallAppButton';

const navLinks = [
  { href: '/',                     label: 'Home' },
  { href: '/about',                label: 'About' },
  { href: '/services',             label: 'Services' },
  { href: '/doctors',              label: 'Doctors' },
  { href: '/staff',                label: 'Staff' },
  { href: '/blog',                 label: 'Blog' },
  { href: '/hope-clinics-network', label: 'Network' },
  { href: '/gallery',              label: 'Gallery' },
  { href: '/contact',              label: 'Contact' },
];

const languages = [
  { code: 'en', label: 'English',   flag: '🇬🇧' },
  { code: 'fr', label: 'Français',  flag: '🇫🇷' },
  { code: 'es', label: 'Español',   flag: '🇪🇸' },
  { code: 'de', label: 'Deutsch',   flag: '🇩🇪' },
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
  { code: 'ar', label: 'العربية',   flag: '🇸🇦' },
  { code: 'zh', label: '中文',      flag: '🇨🇳' },
  { code: 'hi', label: 'हिन्दी',    flag: '🇮🇳' },
  { code: 'ru', label: 'Русский',   flag: '🇷🇺' },
  { code: 'ko', label: '한국어',    flag: '🇰🇷' },
];

/** Split "/fr/about" → { locale: 'fr', path: '/about' } */
function splitLocale(pathname: string) {
  const seg = pathname.split('/')[1] ?? '';
  if ((routing.locales as readonly string[]).includes(seg)) {
    return { locale: seg, path: pathname.slice(seg.length + 1) || '/' };
  }
  return { locale: routing.defaultLocale as string, path: pathname || '/' };
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const pathname = usePathname() ?? '/';
  const { locale, path } = splitLocale(pathname);
  const currentLang = languages.find(l => l.code === locale) ?? languages[0];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile drawer on navigation
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const isActive = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));

  const switchLanguage = (code: string) => {
    setLangOpen(false);
    if (code === locale) return;
    // Explicit prefix (incl. /en) so next-intl stores the choice in its cookie.
    // Full navigation so the page is re-rendered/translated in the new language.
    const target = `/${code}${path === '/' ? '' : path}${window.location.search}`;
    window.location.assign(target);
  };

  return (
    <header
      className={`fixed left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white shadow-brand' : 'bg-white/95 backdrop-blur-sm shadow-sm'}`}
      style={{ top: '36px' }}
    >
      <nav className="max-w-7xl 2xl:max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-3 flex-shrink-0">
            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-white p-0.5">
              <Image src="/images/Hope_Clinic_logo.jpg" alt="Hope Clinic Koumé" fill className="object-contain" sizes="40px" priority />
            </div>
            <div className="hidden sm:block lg:max-xl:hidden whitespace-nowrap">
              <div className="font-bold text-brand-ink text-sm leading-tight tracking-wide" style={{ fontFamily: 'Cormorant Garamond, serif' }}>HOPE CLINIC</div>
              <div className="text-brand-blue-600 text-[10px] leading-tight font-semibold tracking-widest">KOUMÉ — CMFI</div>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-0.5">
            {navLinks.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}
                className={`px-2 xl:px-2.5 2xl:px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive(href) ? 'text-brand-blue-700 bg-brand-blue-100 font-semibold' : 'text-brand-blue-700 hover:bg-brand-blue-50'
                }`}>
                {label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setLangOpen(o => !o)} aria-haspopup="listbox" aria-expanded={langOpen}
                aria-label={`Language: ${currentLang.label}`}
                className="flex items-center gap-1 text-sm text-brand-blue-700 transition-colors px-2 py-1.5 rounded-md hover:bg-brand-blue-50">
                <Globe className="w-4 h-4" />
                <span>{currentLang.flag}</span>
                <span className="hidden xl:inline text-xs uppercase">{currentLang.code}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {langOpen && (
                <div role="listbox" className="absolute right-0 top-full mt-1 bg-white border border-brand-blue-100 rounded-lg shadow-xl py-1 w-44 z-50 notranslate" translate="no">
                  {languages.map(lang => (
                    <button key={lang.code} role="option" aria-selected={currentLang.code === lang.code}
                      onClick={() => switchLanguage(lang.code)}
                      className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-brand-blue-50 transition-colors ${
                        currentLang.code === lang.code ? 'text-brand-ink font-bold' : 'text-brand-body'
                      }`}>
                      <span>{lang.flag}</span><span>{lang.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link href="/dashboard" title="Track my appointment"
              className="hidden md:flex items-center gap-1 text-brand-blue-700 px-2 py-1.5 rounded-md hover:bg-brand-blue-50 text-sm">
              <SearchIcon className="w-4 h-4" /><span className="hidden 2xl:inline">Track</span>
            </Link>

            <InstallAppButton variant="nav" />
            <InstallAppButton variant="icon" />

            <Link href="/booking"
              className="hidden md:flex items-center whitespace-nowrap gap-1 bg-brand-yellow-400 text-brand-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-yellow-500 hover:-translate-y-0.5 transition-all shadow-md">
              Book Appointment
            </Link>

            <button onClick={() => setMobileOpen(o => !o)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-md text-brand-blue-700 hover:bg-brand-blue-50 transition-colors">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-brand-blue-100 py-3 bg-white max-h-[calc(100vh-110px)] overflow-y-auto">
            {navLinks.map(({ href, label }) => (
              <Link key={href} href={href}
                className={`block px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive(href) ? 'text-brand-blue-700 bg-brand-blue-100 font-semibold' : 'text-brand-blue-700 hover:bg-brand-blue-50'
                }`}>
                {label}
              </Link>
            ))}
            <Link href="/dashboard" className="block px-4 py-2.5 text-sm font-medium text-brand-blue-700 hover:bg-brand-blue-50">
              Track my appointment
            </Link>
            <Link href="/app" className="block px-4 py-2.5 text-sm font-semibold text-brand-blue-600 hover:bg-brand-blue-50">
              📱 Download the app
            </Link>
            <div className="px-4 pt-3 pb-1 border-t border-brand-blue-100 mt-2">
              <Link href="/booking"
                className="w-full block text-center bg-brand-yellow-400 text-brand-ink px-4 py-2.5 rounded-lg text-sm font-bold hover:bg-brand-yellow-500 transition-colors">
                Book Appointment
              </Link>
            </div>
          </div>
        )}
      </nav>
      {langOpen && <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} aria-hidden />}
    </header>
  );
}
