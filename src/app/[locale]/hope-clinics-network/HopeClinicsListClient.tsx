'use client';
import { MapPin, Calendar, CheckCircle, Clock, Navigation } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchClinics, SEED_CLINICS, type ClinicLocation } from '@/lib/network-data';

const statusConfig = {
  ACTIVE:          { label: 'Active',         color: '#15803D', bg: '#DCFCE7', icon: CheckCircle },
  PLANNED:         { label: 'Planned',         color: '#1D4ED8', bg: '#DBEAFE', icon: Navigation },
  IN_CONSTRUCTION: { label: 'In Construction', color: '#B45309', bg: '#FEF3C7', icon: Clock },
  HISTORICAL:      { label: 'Historical',      color: '#4B5563', bg: '#F3F4F6', icon: MapPin },
} as const;

type StatusKey = keyof typeof statusConfig;

const regions = [
  { key: 'East Cameroon' as const, label: 'East Region of Cameroon', emoji: '🇨🇲', desc: 'The birthplace and HQ of the Hope Clinic network' },
  { key: 'Cameroon'      as const, label: 'Rest of Cameroon',        emoji: '🇨🇲', desc: "Expanding healthcare across Cameroon's major cities" },
  { key: 'Africa'        as const, label: 'Africa',                  emoji: '🌍', desc: 'A continent-wide healing ministry' },
  { key: 'World'         as const, label: 'The World',               emoji: '🌏', desc: 'Reaching beyond Africa to the nations' },
] as const;

export default function HopeClinicsListClient() {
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
      {regions.map(({ key, label, emoji, desc }) => {
        const regionClinics = clinics.filter(c => c.region === key);
        if (!regionClinics.length) return null;
        return (
          <section key={key} className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl">{emoji}</span>
              <div>
                <h2 className="text-2xl font-bold text-brand-ink"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {label}
                </h2>
                <p className="text-brand-muted text-sm">{desc} — {regionClinics.length} location{regionClinics.length !== 1 ? 's' : ''}</p>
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
                        {clinic.name}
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
                        {clinic.description}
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
