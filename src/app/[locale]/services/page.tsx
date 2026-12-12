'use client';
import Image from '@/components/ui/SafeImage';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Clock } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { departments as SEED_DEPTS } from '@/data/departments';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';

interface DbDept {
  id: string; slug: string; name: string; description?: string;
  icon_name?: string; image_url?: string; features?: string[];
  is_active: boolean; order_index: number;
}

const ICON_MAP: Record<string, string> = {
  emergency: '🚨', icu: '💉', surgery: '⚕️', pediatrics: '👶',
  cardiology: '❤️', gynecology: '🌸', 'internal-medicine': '🩺',
  laboratory: '🔬', radiology: '📡', pharmacy: '💊',
  maternity: '🤱', dental: '🦷', spiritual: '✝️', holistic: '🌿', mobile: '🚐',
};

const SEED_MAPPED: DbDept[] = SEED_DEPTS.map(d => ({
  id: d.id, slug: d.slug, name: d.name, description: d.description,
  icon_name: d.iconName, image_url: d.imageUrl, features: [],
  is_active: d.isActive, order_index: d.order,
}));

async function fetchDepartments(): Promise<DbDept[]> {
  try {
    const res = await fetch('/api/admin/departments');
    if (res.ok) {
      const data = await res.json() as DbDept[];
      const active = data.filter(d => d.is_active !== false);
      if (active.length > 0) return active;
    }
  } catch (e) {
    console.error('[fetchDepartments] API error:', e);
  }
  return SEED_MAPPED;
}


export default function ServicesPage() {
  const fr = (usePathname() ?? '').startsWith('/fr');
  const info = useSiteInfo();
  const schedule = info.hours.map(h => ({ days: h.days, hours: h.emergency ? `${h.hours} · ${info.emergency_phone}` : h.hours, emg: !!h.emergency }));
  const { data: depts, loading } = useSupabaseRealtime<DbDept[]>(
    'departments',
    fetchDepartments,
    SEED_MAPPED,
  );

  return (
    <div className="bg-surface-soft">

      {/* Hero */}
      <div className="page-hero relative py-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/site/page-services.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
          <span className="brand-kicker">Comprehensive Healthcare</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Our Medical Services
          </h1>
          <p className="text-brand-blue-50 text-lg">Comprehensive Healthcare for Body, Mind &amp; Spirit</p>
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50">
            <Link href="/" className="hover:text-brand-yellow-300">Home</Link>
            <span>/</span>
            <span className="font-bold text-white">Services</span>
          </nav>
        </div>
      </div>

      {/* Stats strip */}
      <div className="web-only brand-band text-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-center gap-8 text-center">
          {[
            { n: '15',       label: 'Departments' },
            { n: '1,135',    label: 'Surgeries (10 yrs)' },
            { n: '39,757',   label: 'Lab Tests (10 yrs)' },
            { n: '1,576',    label: 'Births (10 yrs)' },
            { n: '24/7',     label: 'Emergency Care' },
          ].map(({ n, label }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-brand-yellow-400"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                {n}
              </div>
              <div className="text-brand-blue-50 text-xs">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Services Grid */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="web-only text-center mb-10">
          <h2 className="text-3xl font-bold text-brand-ink gold-underline gold-underline-center"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            All {loading ? '…' : depts.length} Departments
          </h2>
          <p className="text-brand-body mt-5">Every department staffed by dedicated specialists</p>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
                <div className="h-44 bg-brand-blue-50" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-brand-blue-50 rounded w-3/4" />
                  <div className="h-3 bg-brand-blue-50 rounded" />
                  <div className="h-3 bg-brand-blue-50 rounded w-5/6" />
                  <div className="h-9 bg-brand-blue-50 rounded-lg mt-4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && depts.length === 0 && (
          <div className="text-center py-20 text-brand-muted">
            <p className="text-lg font-medium">No departments available.</p>
            <p className="text-sm mt-1">Please check back later.</p>
          </div>
        )}

        {/* Installed app: two-column tiles, one tap to book that service */}
        {!loading && depts.length > 0 && (
          <ul className="app-only">
            <li className="grid grid-cols-2 gap-2.5">
              {depts.map(dept => (
                <Link key={dept.id} href={`/booking?department=${encodeURIComponent(dept.slug || dept.id)}`}
                  className="bg-white rounded-2xl overflow-hidden border border-brand-blue-100 shadow-sm active:scale-[.98] transition-transform">
                  <span className="relative block h-20 bg-brand-blue-50">
                    <Image src={dept.image_url || '/images/site/page-services.webp'} alt="" fill sizes="50vw" className="object-cover" />
                    <span className="absolute top-1.5 left-1.5 w-7 h-7 rounded-lg bg-white/90 flex items-center justify-center text-sm">{ICON_MAP[dept.slug] || '🏥'}</span>
                  </span>
                  <span className="block px-2.5 pt-2 pb-2.5">
                    <span className="block text-xs font-bold text-brand-ink leading-tight line-clamp-2 min-h-[2rem]">{dept.name}</span>
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue-700" translate="no">{fr ? 'Prendre RDV' : 'Book'} <ArrowRight className="w-3 h-3" /></span>
                  </span>
                </Link>
              ))}
            </li>
          </ul>
        )}

        {/* Departments grid */}
        {!loading && depts.length > 0 && (
          <div className="web-only grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {depts.map((dept) => {
              const icon = ICON_MAP[dept.slug] || '🏥';
              const img = dept.image_url || '/images/site/page-services.webp';
              const features = dept.features && dept.features.length > 0 ? dept.features : [];
              return (
                <div key={dept.id} id={dept.slug}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 group border-b-4 border-brand-blue-600">
                  <div className="relative h-44 overflow-hidden">
                    <Image src={img} alt={dept.name} fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <span className="text-2xl">{icon}</span>
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="font-bold text-brand-ink text-lg mb-2 group-hover:text-brand-blue-700 transition-colors"
                      style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                      {dept.name}
                    </h3>
                    {dept.description && (
                      <p className="text-brand-body text-sm leading-relaxed mb-4 line-clamp-3">{dept.description}</p>
                    )}
                    {features.length > 0 && (
                      <ul className="space-y-1 mb-4">
                        {features.slice(0, 4).map((f: string) => (
                          <li key={f} className="flex items-center gap-2 text-xs text-brand-body">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-yellow-400 flex-shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link href={`/booking?department=${encodeURIComponent(dept.slug || dept.id)}`}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors text-white bg-brand-blue-600 hover:bg-brand-blue-700">
                      Book This Service <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Special pillars */}
      <section className="web-only py-14 brand-band text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-8"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Beyond Medical Care — Hope Clinic&apos;s Unique Pillars
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: '✝️', title: 'Hope Spiritual Clinic', desc: 'Prayer, pastoral care, and spiritual healing alongside medical treatment. Healing the whole person — body, soul, and spirit.' },
              { icon: '🌿', title: 'Hope Holistic Clinic',  desc: 'Marital counselling, career guidance, family therapy, and complete wholistic wellbeing — because health is more than the physical.' },
              { icon: '🚐', title: 'Hope Mobile Clinic',    desc: '23 campaigns, 15,726 patients reached. Field outreach brings healthcare to the most remote villages and underserved communities.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-brand-blue-700/70 border border-white/25 rounded-xl p-6 text-center hover:bg-white/10 transition-all">
                <div className="text-4xl mb-3">{icon}</div>
                <h3 className="font-bold text-brand-yellow-300 text-lg mb-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{title}</h3>
                <p className="text-brand-blue-50 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Working Hours */}
      <section className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <Clock className="w-8 h-8 text-brand-blue-700 mx-auto mb-2" />
            <h2 className="text-2xl font-bold text-brand-ink"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              Working Hours
            </h2>
          </div>
          <div className="space-y-2">
            {schedule.map(({ days, hours, emg }) => (
              <div key={days}
                className={`flex items-center justify-between p-4 rounded-xl border ${
                  emg
                    ? 'bg-brand-red-500/5 border-brand-red-500/30'
                    : 'bg-surface-soft border-brand-blue-100 hover:border-brand-blue-600/30'
                }`}>
                <span className={`font-medium text-sm ${emg ? 'text-brand-red-600' : 'text-brand-ink'}`}>{days}</span>
                <span className={`font-bold text-sm ${emg ? 'text-brand-red-600' : 'text-brand-blue-700'}`}>{hours}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="web-only py-14 pattern-yellow text-brand-ink text-center">
        <h2 className="text-3xl font-bold mb-3"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          Need Medical Care?
        </h2>
        <p className="text-brand-ink mb-6">Our dedicated team is ready to help you today.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/booking"
            className="bg-brand-blue-700 text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-blue-600 transition-colors">
            Book Appointment
          </Link>
          <a href={telHref(info.emergency_phone)}
            className="border-2 border-brand-ink text-brand-ink px-8 py-3 rounded-xl font-bold hover:bg-brand-blue-700/10 transition-colors">
            Call {info.emergency_phone}
          </a>
        </div>
      </section>
    </div>
  );
}
