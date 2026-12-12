'use client';
import { useState } from 'react';
import Image from '@/components/ui/SafeImage';
import Link from 'next/link';
import { staffCounts, staff as SEED_STAFF } from '@/data/staff';
import { initials } from '@/lib/utils';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import type { StaffCategory } from '@/types';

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

const tabs: { key: StaffCategory; label: string; labelFr: string; emoji: string; total: number }[] = [
  { key: 'TOP_ADMINISTRATION', label: 'Administration',    labelFr: 'Direction',              emoji: '👑', total: staffCounts.TOP_ADMINISTRATION },
  { key: 'RESIDENT_DOCTORS',   label: 'Resident Doctors', labelFr: 'Médecins Résidents',     emoji: '⚕️', total: staffCounts.RESIDENT_DOCTORS },
  { key: 'MAIN_NURSES',        label: 'Main Nurses',      labelFr: 'Infirmières Principales', emoji: '🩺', total: staffCounts.MAIN_NURSES },
  { key: 'MIDWIVES',           label: 'Midwives',         labelFr: 'Sages-Femmes',           emoji: '🤱', total: staffCounts.MIDWIVES },
  { key: 'AIDING_NURSES',      label: 'Aiding Nurses',    labelFr: 'Infirmiers Auxiliaires', emoji: '💉', total: staffCounts.AIDING_NURSES },
  { key: 'SUPPORT_STAFF',      label: 'Support Staff',    labelFr: 'Personnel de Soutien',   emoji: '🏥', total: staffCounts.SUPPORT_STAFF },
];

const badgeColors: Record<StaffCategory, string> = {
  TOP_ADMINISTRATION: 'bg-brand-blue-700 text-white',
  RESIDENT_DOCTORS:   'bg-brand-blue-700 text-white',
  MAIN_NURSES:        'bg-green-700 text-white',
  MIDWIVES:           'bg-pink-600 text-white',
  AIDING_NURSES:      'bg-purple-600 text-white',
  SUPPORT_STAFF:      'bg-brand-yellow-400 text-brand-ink',
};

export default function StaffPage() {
  const [activeTab, setActiveTab] = useState<StaffCategory>('TOP_ADMINISTRATION');

  const { data: allStaff, loading } = useSupabaseRealtime<DbStaff[]>('staff', fetchStaff, SEED_ROWS);

  const members = allStaff.filter(s => s.category === activeTab).sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  const activeInfo = tabs.find(t => t.key === activeTab)!;

  return (
    <div className="bg-surface-soft">
      {/* Hero */}
      <div className="page-hero relative py-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/site/page-staff.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
          <span className="brand-kicker">Our People</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Our Staff
          </h1>
          <p className="text-brand-blue-50 text-lg">87 dedicated healthcare professionals serving with compassion</p>
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50">
            <Link href="/" className="hover:text-brand-yellow-300">Home</Link>
            <span>/</span>
            <span className="font-bold text-white">Staff</span>
          </nav>
        </div>
      </div>

      {/* Stats banner */}
      <div className="brand-band text-white py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-center gap-8 text-center text-sm">
          {tabs.map(({ emoji, label, total }) => (
            <div key={label}>
              <span className="text-brand-yellow-400 font-bold text-xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{total}</span>
              <span className="text-brand-blue-50 ml-1">{label}</span>
            </div>
          ))}
          <div>
            <span className="text-brand-yellow-400 font-bold text-xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>87</span>
            <span className="text-brand-blue-50 ml-1">Total Staff</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-brand-blue-100 sticky top-[88px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto gap-0">
            {tabs.map(({ key, label, emoji, total }) => (
              <button key={key} onClick={() => setActiveTab(key)}
                className={`flex-shrink-0 px-4 py-3.5 text-sm font-semibold border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === key
                    ? 'border-brand-blue-600 text-brand-blue-700'
                    : 'border-transparent text-brand-body hover:text-brand-blue-700'
                }`}>
                <span>{emoji}</span>
                <span className="hidden sm:inline">{label}</span>
                <span className="ml-1 text-xs bg-brand-blue-50 text-brand-blue-700 px-1.5 py-0.5 rounded-full font-bold">
                  {total}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Staff Cards */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-brand-ink"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {activeInfo.emoji} {activeInfo.label}
            <span className="ml-2 text-sm font-medium text-brand-muted">({activeInfo.total} total)</span>
          </h2>
          <p className="text-brand-muted text-xs mt-1">
            {activeInfo.label} / {activeInfo.labelFr}
            {activeInfo.total > members.length && (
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
                  {tabs.find(t => t.key === member.category)?.label}
                </span>
                <h3 className="font-bold text-brand-ink text-sm mt-2 leading-tight"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {member.name}
                </h3>
                <p className="text-brand-blue-700 text-xs font-medium mt-0.5">{member.title}</p>
                {member.department && (
                  <p className="text-brand-muted text-xs mt-0.5">{member.department}</p>
                )}
                {member.bio && (
                  <p className="text-brand-body text-xs mt-2 line-clamp-2 leading-relaxed">{member.bio}</p>
                )}
              </div>
            </div>
          ))}

          {/* Placeholder card if total > shown */}
          {activeInfo.total > members.length && (
            <div className="bg-brand-blue-50 rounded-xl border-2 border-dashed border-brand-blue-100 flex flex-col items-center justify-center p-6 text-center">
              <div className="text-3xl mb-2">{activeInfo.emoji}</div>
              <p className="text-brand-muted text-sm font-medium">
                +{activeInfo.total - members.length} more
              </p>
              <p className="text-brand-muted text-xs mt-1">{activeInfo.label}</p>
            </div>
          )}
        </div>
        )}
      </section>

      {/* Join CTA */}
      <section className="py-12 bg-brand-blue-700 text-white text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Join Our Healing Team
          </h2>
          <p className="text-brand-blue-50 mb-6 text-sm">
            Are you a healthcare professional passionate about serving humanity? Hope Clinic Koumé
            welcomes dedicated individuals to join our 87-strong team.
          </p>
          <Link href="/contact"
            className="inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-6 py-3 rounded-xl font-bold hover:bg-brand-yellow-500 transition-colors">
            Get in Touch
          </Link>
        </div>
      </section>
    </div>
  );
}
