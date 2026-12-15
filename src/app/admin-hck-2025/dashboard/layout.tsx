'use client';
import { PAYMENTS_LIVE } from '@/lib/site-settings';
import { useState, useEffect } from 'react';
import { AdminContext, useAdmin, type AdminMe } from '@/components/admin/AdminContext';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, LayoutTemplate, Home, Rss, Info, Building2, Stethoscope,
  UserCheck, Users, FileText, Image as ImageIcon, Star,
  Calendar, Mail, MapPin, Handshake, Settings, Shield,
  LogOut, Menu, Bell, ChevronDown, ChevronRight, Megaphone, Sparkles, AlertTriangle, ExternalLink, CalendarClock, CalendarDays, BarChart3, History, KeyRound, Wallet, BellRing, Bot, BookOpen, Search, Smartphone, CalendarCheck, PanelBottom,
} from 'lucide-react';

/* ─── Nav definition ─── */
type NavLeaf   = { label: string; href: string; icon: React.ComponentType<{className?: string}>; superAdminOnly?: boolean };
type NavGroup  = { label: string; icon: React.ComponentType<{className?: string}>; children: NavLeaf[] };
type NavItem   = NavLeaf | NavGroup;

const BASE = '/admin-hck-2025/dashboard';

const NAV: NavItem[] = [
  { label: 'Dashboard', href: BASE, icon: LayoutDashboard },
  { label: 'AI Assistant', href: `${BASE}/assistant`, icon: Bot },
  { label: 'Ministry Knowledge', href: `${BASE}/knowledge`, icon: BookOpen },
  {
    label: 'Website Content', icon: Home,
    children: [
      { label: 'Publicities', href: `${BASE}/publicities`, icon: Megaphone },
      { label: 'Main Campaign', href: `${BASE}/campaign`, icon: Sparkles },
      { label: 'Homepage',    href: `${BASE}/home`,        icon: Home },
      { label: 'News Bar',    href: `${BASE}/news-bar`,    icon: Rss },
      { label: 'Departments', href: `${BASE}/departments`, icon: Building2 },
      { label: 'Services',    href: `${BASE}/services`,    icon: Stethoscope },
    ],
  },
  {
    label: 'Website Pages', icon: LayoutTemplate,
    children: [
      { label: 'About page',    href: `${BASE}/about`,          icon: Info },
      { label: 'Services page', href: `${BASE}/pages/services`, icon: Stethoscope },
      { label: 'Doctors page',  href: `${BASE}/pages/doctors`,  icon: UserCheck },
      { label: 'Staff page',    href: `${BASE}/pages/staff`,    icon: Users },
      { label: 'Gallery page',  href: `${BASE}/pages/gallery`,  icon: ImageIcon },
      { label: 'Network page',  href: `${BASE}/pages/network`,  icon: MapPin },
      { label: 'Contact page',  href: `${BASE}/pages/contact`,  icon: Mail },
      { label: 'Blog page',     href: `${BASE}/pages/blog`,     icon: FileText },
      { label: 'Article pages', href: `${BASE}/pages/article`, icon: FileText },
      { label: 'Doctor profiles', href: `${BASE}/pages/doctor`, icon: UserCheck },
      { label: 'Booking page',  href: `${BASE}/pages/booking`,  icon: Calendar },
      { label: 'Track a booking', href: `${BASE}/pages/tracker`, icon: Search },
      { label: 'Feedback page', href: `${BASE}/pages/feedback`, icon: Star },
      { label: 'Privacy policy', href: `${BASE}/pages/privacy`, icon: Shield },
      { label: 'App download',  href: `${BASE}/pages/app`,      icon: Smartphone },
      { label: 'App: My appointments', href: `${BASE}/pages/visits`, icon: CalendarCheck },
      { label: 'App: More',     href: `${BASE}/pages/more`,     icon: PanelBottom },
    ],
  },
  {
    label: 'Medical Staff', icon: UserCheck,
    children: [
      { label: 'Doctors',   href: `${BASE}/doctors`, icon: UserCheck },
      { label: 'All Staff', href: `${BASE}/staff`,   icon: Users },
    ],
  },
  {
    label: 'Content', icon: FileText,
    children: [
      { label: 'Blog & News',   href: `${BASE}/blog`,         icon: FileText },
      { label: 'Gallery',       href: `${BASE}/gallery`,      icon: ImageIcon },
      { label: 'Testimonials',  href: `${BASE}/testimonials`, icon: Star },
    ],
  },
  {
    label: 'Operations', icon: Calendar,
    children: [
      { label: 'Reception Calendar', href: `${BASE}/calendar`, icon: CalendarDays },
      { label: 'Appointments', href: `${BASE}/appointments`, icon: Calendar },
      { label: 'Schedule',     href: `${BASE}/schedule`,     icon: CalendarClock },
      { label: 'Statistics',   href: `${BASE}/stats`,        icon: BarChart3 },
      ...(PAYMENTS_LIVE ? [{ label: 'Payments', href: `${BASE}/payments`, icon: Wallet }] : []),
      { label: 'Notifications', href: `${BASE}/notifications`, icon: BellRing },
      { label: 'Messages',     href: `${BASE}/contact`,      icon: Mail },
      { label: 'Network',      href: `${BASE}/network`,      icon: MapPin },
    ],
  },
  {
    label: 'System', icon: Settings,
    children: [
      { label: 'Partners',    href: `${BASE}/partners`,  icon: Handshake },
      { label: 'Settings',    href: `${BASE}/settings`,  icon: Settings },
      { label: 'Admin Users', href: `${BASE}/admins`,    icon: Shield, superAdminOnly: true },
      { label: 'Security',    href: `${BASE}/security`,  icon: KeyRound },
    ],
  },
];

/* ─── Individual nav link ─── */
function Leaf({ item, onNav }: { item: NavLeaf; onNav?: () => void }) {
  const pathname  = usePathname();
  const me = useAdmin();
  if (item.superAdminOnly && me?.role !== 'super_admin') return null;
  const isActive  = pathname === item.href || (item.href !== BASE && pathname.startsWith(`${item.href}/`));
  return (
    <Link
      href={item.href}
      onClick={onNav}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
        isActive
          ? 'bg-brand-yellow-400 text-brand-ink font-bold'
          : 'text-brand-blue-50 hover:text-white hover:bg-white/10'
      }`}
    >
      <item.icon className="w-4 h-4 flex-shrink-0" />
      {item.label}
    </Link>
  );
}

/* ─── Collapsible group ─── */
function Group({ item, onNav }: { item: NavGroup; onNav?: () => void }) {
  const pathname  = usePathname();
  const hasActive = item.children.some(c => pathname.startsWith(c.href));
  const [open, setOpen] = useState(hasActive);

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-brand-blue-50 hover:text-white hover:bg-white/10 transition-colors"
      >
        <item.icon className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1 text-left">{item.label}</span>
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </button>
      {open && (
        <div className="ml-3 mt-0.5 pl-2 border-l border-white/10 space-y-0.5">
          {item.children.map(child => (
            <Leaf key={child.href} item={child} onNav={onNav} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Sidebar content ─── */
function SidebarContent({ onNav }: { onNav?: () => void }) {
  const router = useRouter();

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.replace('/admin-hck-2025');
    router.refresh();
  };

  return (
    <div className="flex flex-col h-full bg-brand-blue-600 text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10 flex-shrink-0">
        <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-white p-0.5 flex-shrink-0">
          <Image src="/images/Hope_Clinic_logo.jpg" alt="Hope Clinic" fill className="object-contain" sizes="36px" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-sm leading-tight text-white truncate"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            HOPE CLINIC
          </p>
          <p className="text-white text-[10px] font-semibold tracking-wider">ADMIN PORTAL</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {NAV.map(item =>
          'href' in item
            ? <Leaf key={item.href} item={item as NavLeaf} onNav={onNav} />
            : <Group key={item.label} item={item as NavGroup} onNav={onNav} />
        )}
      </nav>

      {/* Logout */}
      <div className="flex-shrink-0 px-2 py-3 border-t border-white/10 space-y-0.5">
        <a href="/" target="_blank" rel="noopener noreferrer"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-brand-blue-50 hover:text-white hover:bg-white/10 transition-colors">
          <ExternalLink className="w-4 h-4" />
          View Website
        </a>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-brand-blue-50 hover:text-white hover:bg-brand-red-500 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

/* ─── Layout ─── */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router  = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const [me, setMe]                   = useState<AdminMe | null>(null);
  const [checking, setChecking]       = useState(true);
  const [unread, setUnread]           = useState(0);
  const [pending, setPending]         = useState(0);
  const [db, setDb]                   = useState<{ database: string; jwtSecretConfigured?: boolean } | null>(null);
  const adminName = me?.name ?? 'Admin';

  // Auth check — redirect if no valid session
  useEffect(() => {
    fetch('/api/admin/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) {
          router.replace('/admin-hck-2025');
        } else {
          setMe(d);
          setChecking(false);
        }
      })
      .catch(() => router.replace('/admin-hck-2025'));
  }, [router]);

  // Notification counts + database health (refreshed every minute)
  useEffect(() => {
    if (checking) return;
    const load = () => {
      fetch('/api/admin/dashboard-stats').then(r => r.ok ? r.json() : null).then(d => {
        if (d) { setUnread(d.unreadMessages ?? 0); setPending(d.pendingAppointments ?? 0); }
      }).catch(() => {});
      fetch('/api/health').then(r => r.json()).then(setDb).catch(() => setDb({ database: 'unreachable' }));
    };
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [checking]);

  const adminsOnly = pathname.startsWith(`${BASE}/admins`);

  if (checking) {
    return (
      <div className="min-h-screen bg-brand-blue-600 flex items-center justify-center">
        <span className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <AdminContext.Provider value={me}>
    <div className="flex h-screen bg-brand-blue-50 overflow-hidden">

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-shrink-0 flex-col shadow-xl">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <aside className="w-60 flex-shrink-0 flex flex-col shadow-2xl">
            <SidebarContent onNav={() => setSidebarOpen(false)} />
          </aside>
          <div
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-brand-blue-100 px-4 sm:px-6 py-3 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-brand-ink hover:bg-brand-blue-50 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-brand-ink font-semibold text-sm hidden sm:block">
              Hope Clinic Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link href={`${BASE}/appointments`} title={`${pending} pending appointment(s)`}
              className="relative p-2 rounded-lg text-brand-body hover:bg-brand-blue-50 transition-colors" aria-label={`${pending} pending appointments`}>
              <Calendar className="w-5 h-5" />
              {pending > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-yellow-400 text-brand-ink text-[10px] font-bold flex items-center justify-center">{pending > 99 ? '99+' : pending}</span>}
            </Link>
            <Link href={`${BASE}/contact`} title={`${unread} unread message(s)`}
              className="relative p-2 rounded-lg text-brand-body hover:bg-brand-blue-50 transition-colors" aria-label={`${unread} unread messages`}>
              <Bell className="w-5 h-5" />
              {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-red-500 text-white text-[10px] font-bold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>}
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brand-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {adminName.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-semibold text-brand-ink hidden sm:block">{adminName}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {db && db.database !== 'ok' && (
            <div role="alert" className="mb-5 flex gap-3 items-start bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-sm">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {db.database === 'not_configured' ? 'Database not configured' : 'Database unreachable'} — changes cannot be saved right now.
                </p>
                <p className="mt-0.5 text-amber-800">
                  The public website keeps working with built-in content. Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>, <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in Vercel and run <code className="font-mono">supabase/migrations</code> (see README).
                </p>
              </div>
            </div>
          )}
          {db?.jwtSecretConfigured === false && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-sm">
              <strong>Security:</strong> <code className="font-mono">ADMIN_JWT_SECRET</code> is not set (or shorter than 16 characters). Set a long random value in the Vercel environment.
            </div>
          )}
          {adminsOnly && me?.role !== 'super_admin' ? (
            <div className="bg-white rounded-2xl border border-brand-blue-100 p-10 text-center">
              <Shield className="w-10 h-10 text-brand-muted mx-auto mb-3" />
              <p className="font-semibold text-brand-ink">Super admin access required</p>
              <p className="text-sm text-brand-muted mt-1">Ask a super administrator to manage admin accounts.</p>
            </div>
          ) : children}
        </main>
      </div>
    </div>
    </AdminContext.Provider>
  );
}

