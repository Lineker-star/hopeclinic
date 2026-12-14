'use client';
import type { ComponentType } from 'react';
import Image from '@/components/ui/SafeImage';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Clock } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { departments as SEED_DEPTS } from '@/data/departments';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { Buttons, Paragraphs, RowText, useSection } from '@/components/home/HomeContent';
import { Banner, Counted, Sections, display, wrap } from './PageParts';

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

const Hero = () => <Banner id="services_hero" />;

function Stats() {
  const s = useSection('services_stats');
  return (
    <div className="web-only brand-band text-white py-6">
      <div className={`${wrap} flex flex-wrap justify-center gap-8 text-center`}>
        {s.list('items').map((x, i) => (
          <div key={i}>
            <div className="text-3xl font-bold text-brand-yellow-400" style={display}>{x.t('value')}</div>
            <div className="text-brand-blue-50 text-xs">{x.t('label')}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function List() {
  const sec = useSection('services_list');
  const fr = (usePathname() ?? '').startsWith('/fr');
  const { data: depts, loading } = useSupabaseRealtime<DbDept[]>('departments', fetchDepartments, SEED_MAPPED);
  return (
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="web-only text-center mb-10">
          <h2 className="text-3xl font-bold text-brand-ink gold-underline gold-underline-center"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <Counted sec={sec} k="title" n={loading ? '…' : depts.length} />
          </h2>
          <div className="mt-5 space-y-2"><Paragraphs sec={sec} k="text" className="text-brand-body" /></div>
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
                    <span className="block text-xs font-bold text-brand-ink leading-tight line-clamp-2 min-h-[2rem]"><RowText row={dept} k="name" /></span>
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
                      <RowText row={dept} k="name" />
                    </h3>
                    {dept.description && (
                      <p className="text-brand-body text-sm leading-relaxed mb-4 line-clamp-3"><RowText row={dept} k="description" /></p>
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
                      {sec.t('book')} <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
  );
}

function Pillars() {
  const s = useSection('services_pillars');
  return (
    <section className="web-only py-14 brand-band text-white">
      <div className={wrap}>
        {s.has('title') && <h2 className="text-3xl font-bold text-center mb-8" style={display}>{s.t('title')}</h2>}
        <div className="grid md:grid-cols-3 gap-6">
          {s.list('items').map((x, i) => (
            <div key={i} className="bg-brand-blue-700/70 border border-white/25 rounded-xl p-6 text-center hover:bg-white/10 transition-all">
              {x.has('emoji') && <div className="text-4xl mb-3">{x.s('emoji')}</div>}
              <h3 className="font-bold text-brand-yellow-300 text-lg mb-2" style={display}>{x.t('title')}</h3>
              <p className="text-brand-blue-50 text-sm">{x.t('text')}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Hours() {
  const s = useSection('services_hours');
  const info = useSiteInfo();
  return (
    <section className="py-14 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <Clock className="w-8 h-8 text-brand-blue-700 mx-auto mb-2" />
          {s.has('title') && <h2 className="text-2xl font-bold text-brand-ink" style={display}>{s.t('title')}</h2>}
        </div>
        <div className="space-y-2">
          {info.hours.map(({ days, hours, emergency: emg }) => (
            <div key={days} className={`flex items-center justify-between p-4 rounded-xl border ${emg ? 'bg-brand-red-500/5 border-brand-red-500/30' : 'bg-surface-soft border-brand-blue-100 hover:border-brand-blue-600/30'}`}>
              <span className={`font-medium text-sm ${emg ? 'text-brand-red-600' : 'text-brand-ink'}`}>{days}</span>
              <span className={`font-bold text-sm ${emg ? 'text-brand-red-600' : 'text-brand-blue-700'}`}>{emg ? `${hours} · ${info.emergency_phone}` : hours}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta() {
  const s = useSection('services_cta');
  const info = useSiteInfo();
  return (
    <section className="web-only py-14 pattern-yellow text-brand-ink text-center px-4">
      {s.has('title') && <h2 className="text-3xl font-bold mb-3" style={display}>{s.t('title')}</h2>}
      <div className="space-y-2 mb-6"><Paragraphs sec={s} k="text" className="text-brand-ink" /></div>
      <Buttons sec={s} className="justify-center" after={s.on('show_call') && (
        <a href={telHref(info.emergency_phone)} className="border-2 border-brand-ink text-brand-ink px-8 py-3 rounded-xl font-bold hover:bg-brand-blue-700/10 transition-colors">{s.t('call')} {info.emergency_phone}</a>
      )} />
    </section>
  );
}

const VIEW: Record<string, ComponentType> = { services_hero: Hero, services_stats: Stats, services_list: List, services_pillars: Pillars, services_hours: Hours, services_cta: Cta };
export default function ServicesSections() {
  return <Sections view={VIEW} />;
}
