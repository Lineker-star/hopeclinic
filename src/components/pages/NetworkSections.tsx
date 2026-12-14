'use client';
import type { ComponentType } from 'react';
import { MapPin, Calendar, CheckCircle, Clock, Navigation } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchClinics, SEED_CLINICS, type ClinicLocation } from '@/lib/network-data';
import NetworkMapWrapper from '@/components/map/NetworkMapWrapper';
import { RowText, useSection } from '@/components/home/HomeContent';
import { Banner, CallToAction, Sections, display, wrap } from './PageParts';

const statusConfig = {
  ACTIVE:          { label: 'Active',         color: '#15803D', bg: '#DCFCE7', icon: CheckCircle },
  PLANNED:         { label: 'Planned',         color: '#1D4ED8', bg: '#DBEAFE', icon: Navigation },
  IN_CONSTRUCTION: { label: 'In Construction', color: '#B45309', bg: '#FEF3C7', icon: Clock },
  HISTORICAL:      { label: 'Historical',      color: '#4B5563', bg: '#F3F4F6', icon: MapPin },
} as const;

type StatusKey = keyof typeof statusConfig;

function Clinics() {
  const regions = useSection('network_list').list('regions');
  const { data: clinics, loading } = useSupabaseRealtime<ClinicLocation[]>(
    'hope_clinic_locations',
    fetchClinics,
    SEED_CLINICS,
  );

  if (loading) {
    return (
      <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-5 animate-pulse border-l-4 border-brand-blue-100">
              <div className="h-4 bg-brand-blue-50 rounded w-3/4 mb-2" />
              <div className="h-3 bg-brand-blue-50 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      {regions.map((g, n) => {
        const regionClinics = clinics.filter(c => c.region === g.s('region'));
        if (!regionClinics.length) return null;
        return (
          <section key={n} className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl">{g.s('emoji')}</span>
              <div>
                <h2 className="text-2xl font-bold text-brand-ink"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {g.t('title')}
                </h2>
                <p className="text-brand-muted text-sm">{g.t('text')} — {regionClinics.length} location{regionClinics.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {regionClinics.map((clinic) => {
                const config = statusConfig[clinic.status as StatusKey] ?? statusConfig.PLANNED;
                const StatusIcon = config.icon;
                const isHQ = clinic.name.includes('(HQ)');
                return (
                  <div key={clinic.id}
                    className={`bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all border-l-4 ${isHQ ? 'border-brand-yellow-400' : ''}`}
                    style={!isHQ ? { borderLeftColor: config.color } : undefined}>
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-bold text-brand-ink text-sm leading-tight flex-1 mr-2"
                        style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                        <RowText row={clinic} k="name" />
                        {isHQ && <span className="ml-1 text-brand-yellow-500">★</span>}
                      </h3>
                      <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full flex-shrink-0 font-medium"
                        style={{ color: config.color, backgroundColor: config.bg }}>
                        <StatusIcon className="w-3 h-3" />
                        {config.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-brand-body text-xs mb-1">
                      <MapPin className="w-3 h-3 text-brand-blue-700" />
                      {clinic.city}, {clinic.country}
                    </div>
                    {clinic.yearFounded && (
                      <div className="flex items-center gap-1.5 text-brand-muted text-xs">
                        <Calendar className="w-3 h-3" />
                        Est. {clinic.yearFounded}
                      </div>
                    )}
                    {clinic.description && (
                      <p className="text-brand-muted text-xs mt-2 line-clamp-2 leading-relaxed">
                        <RowText row={clinic} k="description" />
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Hero() {
  const s = useSection('network_hero');
  const { data: clinics } = useSupabaseRealtime<ClinicLocation[]>('hope_clinic_locations', fetchClinics, SEED_CLINICS);
  const count = (...st: string[]) => String(clinics.filter(c => st.includes(c.status)).length);
  const figures: [string, string][] = [[count('ACTIVE'), 'active'], [s.s('patients'), 'patients_label'], [String(new Set(clinics.map(c => c.country)).size), 'countries'], [count('PLANNED', 'IN_CONSTRUCTION'), 'planned']];
  return (
    <Banner id="network_hero" className="py-24">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto mt-8">
        {figures.filter(([n, k]) => n && s.has(k)).map(([n, k]) => (
          <div key={k} className="bg-brand-blue-700/80 backdrop-blur-sm rounded-xl p-4 border border-white/30">
            <div className="text-3xl font-bold text-brand-yellow-400" style={display}>{n}</div>
            <div className="text-brand-blue-50 text-xs mt-1">{s.t(k)}</div>
          </div>
        ))}
      </div>
    </Banner>
  );
}

function WorldMap() {
  const s = useSection('network_map');
  return (
    <>
      {s.on('legend') && (
        <div className="bg-white border-b border-brand-blue-100 py-3">
          <div className="max-w-7xl mx-auto px-4 flex flex-wrap gap-4 justify-center text-sm">
            {Object.entries(statusConfig).map(([key, { label, color }]) => (
              <div key={key} className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} /><span className="text-brand-body">{label}</span></div>
            ))}
          </div>
        </div>
      )}
      <section className={`py-10 ${wrap}`}>
        {s.has('title') && <h2 className="text-2xl font-bold text-brand-ink mb-4 gold-underline" style={display}>{s.t('title')}</h2>}
        <NetworkMapWrapper />
      </section>
    </>
  );
}

const Cta = () => <CallToAction id="network_cta" />;
const VIEW: Record<string, ComponentType> = { network_hero: Hero, network_map: WorldMap, network_list: Clinics, network_cta: Cta };
export default function NetworkSections() {
  return <Sections view={VIEW} />;
}
