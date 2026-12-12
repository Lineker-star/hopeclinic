'use client';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchClinics, SEED_CLINICS, type ClinicLocation } from '@/lib/network-data';
import Link from 'next/link';
import NetworkMapWrapper from '@/components/map/NetworkMapWrapper';
import HopeClinicsListClient from './HopeClinicsListClient';
import { ExternalLink } from 'lucide-react';

const statusConfig = {
  ACTIVE:          { label: 'Active',         color: '#15803D' },
  PLANNED:         { label: 'Planned',         color: '#1D4ED8' },
  IN_CONSTRUCTION: { label: 'In Construction', color: '#B45309' },
  HISTORICAL:      { label: 'Historical',      color: '#4B5563' },
} as const;

export default function HopeClinicsNetworkPage() {
  const { data: clinics } = useSupabaseRealtime<ClinicLocation[]>('hope_clinic_locations', fetchClinics, SEED_CLINICS);
  const activeCt = clinics.filter(l => l.status === 'ACTIVE').length;
  const plannedCt = clinics.filter(l => l.status === 'PLANNED' || l.status === 'IN_CONSTRUCTION').length;
  const countries = new Set(clinics.map(l => l.country)).size;

  return (
    <div className="bg-surface-soft">

      {/* Hero */}
      <div className="page-hero relative py-24 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/site/page-network.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4">
          <span className="brand-kicker">Global Healing Ministry</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-4"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            The Global Hope Clinic Network
          </h1>
          <p className="text-brand-blue-50 text-lg mb-8">
            Functional Clinics | 30,726+ Patients | 10+ Countries | 1 Mission
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { n: String(activeCt),                                  label: 'Active Clinics' },
              { n: '30,726+',                                        label: 'Patients (Latest Yr)' },
              { n: `${countries}`,                                    label: 'Countries' },
              { n: String(plannedCt),                                 label: 'Planned / Building' },
            ].map(({ n, label }) => (
              <div key={label} className="bg-brand-blue-700/80 backdrop-blur-sm rounded-xl p-4 border border-white/30">
                <div className="text-3xl font-bold text-brand-yellow-400"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                  {n}
                </div>
                <div className="text-brand-blue-50 text-xs mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white border-b border-brand-blue-100 py-3">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap gap-4 justify-center text-sm">
          {Object.entries(statusConfig).map(([key, { label, color }]) => (
            <div key={key} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-brand-body">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Map */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-brand-ink mb-4 gold-underline"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          Interactive World Map
        </h2>
        <NetworkMapWrapper />
      </section>

      {/* Live clinic list — subscribes to DB */}
      <HopeClinicsListClient />

      {/* Start a clinic CTA */}
      <section className="py-14 bg-brand-blue-700 text-white text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Start a Hope Clinic in Your City
          </h2>
          <p className="text-brand-blue-50 mb-6 text-sm">
            Do you feel called to bring Hope Clinic to your community? Connect with the Mercy Works
            Department to explore partnership and establish a new clinic.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="https://www.mercyworks.site" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-6 py-3 rounded-xl font-bold hover:bg-brand-yellow-500 transition-colors">
              Contact Mercy Works <ExternalLink className="w-4 h-4" />
            </a>
            <a href="https://www.ztffoundation.org" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border-2 border-white/30 text-white px-6 py-3 rounded-xl font-semibold hover:bg-white/10 transition-colors">
              ZTF Foundation <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
