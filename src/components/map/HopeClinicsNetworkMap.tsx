'use client';
import { BRAND } from '@/lib/brand';
import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, LayerGroup } from 'leaflet';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchClinics, SEED_CLINICS, type ClinicLocation } from '@/lib/network-data';
import { escapeHtml } from '@/lib/utils';

/** Colours and names of the clinic statuses (World map section of the Network page). */
export interface MapKey { status: string; label: string; color: string }
export interface MapProps { keys?: MapKey[]; est?: string; height?: number }
const DEFAULT_KEYS: MapKey[] = [
  { status: 'ACTIVE', label: 'Active', color: '#15803D' }, { status: 'PLANNED', label: 'Planned', color: '#1D4ED8' },
  { status: 'IN_CONSTRUCTION', label: 'In Construction', color: '#B45309' }, { status: 'HISTORICAL', label: 'Historical', color: '#4B5563' },
  { status: 'OUTREACH', label: 'Occasional / Outreach', color: '#7C3AED' },
];

function drawMarkers(L: typeof import('leaflet'), layer: import('leaflet').LayerGroup, clinics: ClinicLocation[], keys: MapKey[], est: string) {
  layer.clearLayers();
  clinics.forEach(clinic => {
    const key = keys.find(k => k.status === clinic.status);
    const color = /^#[0-9a-f]{6}$/i.test(key?.color ?? '') ? key!.color : BRAND.blue600;
    const size = clinic.isHq ? 28 : 20;
    const icon = L.divIcon({
      html: `<div style="width:${size}px;height:${size}px;background:${color};border-radius:50%;border:${clinic.isHq ? 3 : 2}px solid white;box-shadow:${clinic.isHq ? `0 0 0 3px ${color}40,` : ''}0 2px 6px rgba(0,0,0,.4)"></div>`,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2],
    });
    L.marker([clinic.latitude, clinic.longitude], { icon, title: clinic.name })
      .addTo(layer)
      .bindPopup(`
        <div style="font-family:sans-serif;min-width:180px;padding:4px">
          <strong style="color:${BRAND.blue600};font-size:13px">${escapeHtml(clinic.name)}</strong><br>
          <span style="color:${BRAND.body};font-size:11px">${escapeHtml(clinic.city)}, ${escapeHtml(clinic.country)}</span><br>
          ${clinic.yearFounded ? `<span style="color:${BRAND.blue700};font-size:11px">${escapeHtml(est)} ${Number(clinic.yearFounded)}</span><br>` : ''}
          <span style="background:${color};color:white;font-size:10px;padding:2px 6px;border-radius:4px;display:inline-block;margin-top:4px">${escapeHtml(key?.label || clinic.status.replace(/_/g, ' '))}</span>
        </div>`);
  });
}

export default function HopeClinicsNetworkMap({ keys = DEFAULT_KEYS, est = 'Est.', height = 500 }: MapProps) {
  const { data: clinics } = useSupabaseRealtime<ClinicLocation[]>('hope_clinic_locations', fetchClinics, SEED_CLINICS);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const LRef = useRef<typeof import('leaflet') | null>(null);
  const clinicsRef = useRef(clinics);
  const styleRef = useRef({ keys, est });

  // Create the map once (guarded against React double-mount races)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !container.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(container.current, { center: [5, 15], zoom: 3, scrollWheelZoom: false });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);
      map.on('focus', () => map.scrollWheelZoom.enable());
      map.on('blur', () => map.scrollWheelZoom.disable());
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      drawMarkers(L, layerRef.current, clinicsRef.current, styleRef.current.keys, styleRef.current.est);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw whenever the clinics or the colours change (admin edits sync live)
  const keySig = JSON.stringify(keys);
  useEffect(() => {
    clinicsRef.current = clinics; styleRef.current = { keys, est };
    if (LRef.current && layerRef.current) drawMarkers(LRef.current, layerRef.current, clinics, keys, est);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keySig stands for keys
  }, [clinics, keySig, est]);

  useEffect(() => { mapRef.current?.invalidateSize(); }, [height]);

  return (
    <>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div ref={container} role="region" aria-label="Map of Hope Clinic locations" tabIndex={0}
        style={{ height: `min(${height}px, 70vh)`, minHeight: 280, width: '100%', borderRadius: '16px', overflow: 'hidden', zIndex: 0, position: 'relative' }} />
    </>
  );
}
