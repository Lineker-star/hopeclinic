'use client';
import type { ComponentType, ReactNode } from 'react';
import { MapPin, Calendar, CheckCircle, Clock, Navigation, Truck } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchClinics, SEED_CLINICS, type ClinicLocation } from '@/lib/network-data';
import NetworkMapWrapper from '@/components/map/NetworkMapWrapper';
import { RowText, useSection } from '@/components/home/HomeContent';
import { Banner, CallToAction, Sections, display, wrap } from './PageParts';

const ICONS: Record<string, typeof MapPin> = { ACTIVE: CheckCircle, PLANNED: Navigation, IN_CONSTRUCTION: Clock, OUTREACH: Truck };

export interface MapKey { status: string; label: string; name: ReactNode; color: string }
/** The colour keys chosen in the editor (World map section). */
export function useMapKeys(): MapKey[] {
  const s = useSection('network_map');
  return s.list('keys').filter(k => k.has('status')).map(k => ({ status: k.s('status'), label: k.s('label'), name: k.t('label'), color: k.s('color') || '#1769E0' }));
}

function Clinics() {
  const list = useSection('network_list');
  const regions = list.list('regions');
  const map = useSection('network_map');
  const keys = useMapKeys();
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
                <p className="text-brand-muted text-sm">{g.has('text') && <>{g.t('text')} — </>}{regionClinics.length} {regionClinics.length === 1 ? list.t('one') : list.t('many')}</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {regionClinics.map((clinic) => {
                const key = keys.find(k => k.status === clinic.status);
                const config = { color: key?.color ?? '#4B5563', name: key?.name ?? clinic.status.replace(/_/g, ' ').toLowerCase() };
                const StatusIcon = ICONS[clinic.status] ?? MapPin;
                const isHQ = Boolean(clinic.isHq);
                return (
                  <div key={clinic.id}
                    className={`bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all border-l-4 ${isHQ ? 'border-brand-yellow-400' : ''}`}
                    style={!isHQ ? { borderLeftColor: config.color } : undefined}>
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-bold text-brand-ink text-sm leading-tight flex-1 mr-2"
                        style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                        <RowText row={clinic} k="name" />
                        {isHQ && <span className="ml-1 text-brand-yellow-500" title={map.s('hq')} aria-label={map.s('hq')}>★</span>}
                      </h3>
                      <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full flex-shrink-0 font-medium"
                        style={{ color: config.color, backgroundColor: `${config.color}1A` }}>
                        <StatusIcon className="w-3 h-3" />
                        {config.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-brand-body text-xs mb-1">
                      <MapPin className="w-3 h-3 text-brand-blue-700" />
                      {clinic.city}, {clinic.country}
                    </div>
                    {clinic.yearFounded && (
                      <div className="flex items-center gap-1.5 text-brand-muted text-xs">
                        <Calendar className="w-3 h-3" />
                        {map.t('est')} {clinic.yearFounded}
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
  const keys = useMapKeys();
  return (
    <>
      {s.on('legend') && (
        <div className="bg-white border-b border-brand-blue-100 py-3">
          <div className="max-w-7xl mx-auto px-4 flex flex-wrap gap-x-5 gap-y-2 justify-center text-sm">
            {keys.map(k => (
              <div key={k.status} className="flex items-center gap-2"><span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: k.color }} /><span className="text-brand-body">{k.name}</span></div>
            ))}
          </div>
        </div>
      )}
      <section className={`py-10 ${wrap}`}>
        {s.has('title') && <h2 className="text-2xl font-bold text-brand-ink mb-4 gold-underline" style={display}>{s.t('title')}</h2>}
        <NetworkMapWrapper keys={keys.map(({ status, label, color }) => ({ status, label, color }))} est={s.s('est')} height={s.n('height') || 500} />
      </section>
    </>
  );
}

const Cta = () => <CallToAction id="network_cta" />;
const VIEW: Record<string, ComponentType> = { network_hero: Hero, network_map: WorldMap, network_list: Clinics, network_cta: Cta };
export default function NetworkSections() {
  return <Sections view={VIEW} />;
}
