'use client';
import { useState, type ComponentType } from 'react';
import Image from '@/components/ui/SafeImage';
import { staff as SEED_STAFF } from '@/data/staff';
import { initials } from '@/lib/utils';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import type { StaffCategory } from '@/types';
import { RowText, useSection, type Sec } from '@/components/home/HomeContent';
import { Banner, CallToAction, Sections, display, wrap } from './PageParts';

async function fetchStaff(): Promise<DbStaff[]> {
  try {
    const res = await fetch('/api/admin/staff');
    if (res.ok) {
      const data = await res.json() as DbStaff[];
      const active = data.filter(s => s.is_active !== false);
      if (active.length > 0) return active;
    }
  } catch (e) {
    console.error('[fetchStaff] API error:', e);
  }
  return SEED_ROWS;
}

interface DbStaff {
  id: string; name: string; title: string; category: StaffCategory;
  department?: string; image_url?: string; bio?: string;
  is_active: boolean; order_index: number;
}

const SEED_ROWS: DbStaff[] = SEED_STAFF.filter(s => s.isActive).map(s => ({
  id: s.id, name: s.name, title: s.title, category: s.category, department: s.department,
  image_url: s.imageUrl, bio: s.bio, is_active: true, order_index: s.order,
}));

const badgeColors: Record<StaffCategory, string> = {
  TOP_ADMINISTRATION: 'bg-brand-blue-700 text-white',
  RESIDENT_DOCTORS:   'bg-brand-blue-700 text-white',
  MAIN_NURSES:        'bg-green-700 text-white',
  MIDWIVES:           'bg-pink-600 text-white',
  AIDING_NURSES:      'bg-purple-600 text-white',
  SUPPORT_STAFF:      'bg-brand-yellow-400 text-brand-ink',
};

const Hero = () => <Banner id="staff_hero" />;
const Cta = () => <CallToAction id="staff_cta" />;

/** Number typed in the admin, or the people really listed when it is 0. */
const groupTotal = (g: Sec, all: DbStaff[]) => g.n('total') || all.filter(m => m.category === g.s('group')).length;

function Stats() {
  const s = useSection('staff_stats');
  const groups = useSection('staff_team').list('groups');
  const { data: all } = useSupabaseRealtime<DbStaff[]>('staff', fetchStaff, SEED_ROWS);
  const item = (key: string | number, n: React.ReactNode, label: React.ReactNode) => (
    <div key={key}><span className="text-brand-yellow-400 font-bold text-xl" style={display}>{n}</span><span className="text-brand-blue-50 ml-1">{label}</span></div>
  );
  return (
    <div className="brand-band text-white py-5">
      <div className={`${wrap} flex flex-wrap justify-center gap-8 text-center text-sm`}>
        {groups.map((g, i) => item(i, groupTotal(g, all), g.t('label')))}
        {s.has('total') && item('total', s.t('total'), s.t('label'))}
      </div>
    </div>
  );
}

function Team() {
  const groups = useSection('staff_team').list('groups');
  const [tab, setTab] = useState(0);
  const { data: allStaff, loading } = useSupabaseRealtime<DbStaff[]>('staff', fetchStaff, SEED_ROWS);
  const active = groups[tab] ?? groups[0];
  if (!active) return null;
  const totalOf = (g: Sec) => groupTotal(g, allStaff);
  const total = totalOf(active);
  const members = allStaff.filter(m => m.category === active.s('group')).sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  return (
    <>
      <div className="bg-white border-b border-brand-blue-100 sticky top-[88px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto gap-0">
            {groups.map((g, i) => (
              <button key={i} onClick={() => setTab(i)}
                className={`flex-shrink-0 px-4 py-3.5 text-sm font-semibold border-b-2 transition-all flex items-center gap-1.5 ${
                  g === active
                    ? 'border-brand-blue-600 text-brand-blue-700'
                    : 'border-transparent text-brand-body hover:text-brand-blue-700'
                }`}>
                <span>{g.s('emoji')}</span>
                <span className="hidden sm:inline">{g.t('label')}</span>
                <span className="ml-1 text-xs bg-brand-blue-50 text-brand-blue-700 px-1.5 py-0.5 rounded-full font-bold">
                  {totalOf(g)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-brand-ink"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {active.s('emoji')} {active.t('label')}
            <span className="ml-2 text-sm font-medium text-brand-muted">({total} total)</span>
          </h2>
          <p className="text-brand-muted text-xs mt-1">
            {active.t('label')}{active.has('second') && <> / <span translate="no" className="notranslate">{active.s('second')}</span></>}
            {total > members.length && (
              <span className="ml-2 text-brand-blue-600">• Showing {members.length} key members</span>
            )}
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl overflow-hidden shadow-sm border border-brand-blue-100 animate-pulse">
                <div className="h-48 bg-brand-blue-50" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-brand-blue-50 rounded w-1/2" />
                  <div className="h-4 bg-brand-blue-50 rounded w-3/4" />
                  <div className="h-3 bg-brand-blue-50 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && members.length === 0 && (
          <div className="text-center py-20 text-brand-muted">
            <p className="text-lg font-medium">No staff members in this category yet.</p>
          </div>
        )}

        {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {members.map((member) => (
            <div key={member.id}
              className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group border border-brand-blue-100 hover:border-brand-blue-600">
              <div className="relative h-48 overflow-hidden bg-brand-blue-50">
                {member.image_url ? (
                  <Image src={member.image_url} alt={member.name}
                  fill className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 20vw"
                />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-blue-700 to-brand-blue-600">
                    <span className="text-brand-blue-50 text-4xl font-bold" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{initials(member.name)}</span>
                  </div>
                )}
              </div>
              <div className="p-4">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badgeColors[member.category]}`}>
                  {active.t('label')}
                </span>
                <h3 className="font-bold text-brand-ink text-sm mt-2 leading-tight"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {member.name}
                </h3>
                <p className="text-brand-blue-700 text-xs font-medium mt-0.5"><RowText row={member} k="title" /></p>
                {member.department && (
                  <p className="text-brand-muted text-xs mt-0.5">{member.department}</p>
                )}
                {member.bio && (
                  <p className="text-brand-body text-xs mt-2 line-clamp-2 leading-relaxed"><RowText row={member} k="bio" /></p>
                )}
              </div>
            </div>
          ))}

          {/* Placeholder card if total > shown */}
          {total > members.length && (
            <div className="bg-brand-blue-50 rounded-xl border-2 border-dashed border-brand-blue-100 flex flex-col items-center justify-center p-6 text-center">
              <div className="text-3xl mb-2">{active.s('emoji')}</div>
              <p className="text-brand-muted text-sm font-medium">
                +{total - members.length} more
              </p>
              <p className="text-brand-muted text-xs mt-1">{active.t('label')}</p>
            </div>
          )}
        </div>
        )}
      </section>
    </>
  );
}

const VIEW: Record<string, ComponentType> = { staff_hero: Hero, staff_stats: Stats, staff_team: Team, staff_cta: Cta };
export default function StaffSections() {
  return <Sections view={VIEW} />;
}
