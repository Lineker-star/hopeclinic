'use client';
import { BRAND } from '@/lib/brand';
import { useEffect, useRef } from 'react';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { escapeHtml } from '@/lib/utils';
import { telHref } from '@/lib/site-settings';

export default function ContactMap() {
  const info = useSiteInfo();
  const container = useRef<HTMLDivElement>(null);
  const { map_lat: lat, map_lng: lng, emergency_phone: phone, clinic_name: name } = info;

  useEffect(() => {
    let cancelled = false;
    let map: import('leaflet').Map | null = null;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !container.current) return;
      const redIcon = L.divIcon({
        html: `<div style="width:32px;height:32px;background:${BRAND.blue600};border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
      });
      map = L.map(container.current, { center: [lat, lng], zoom: 15, scrollWheelZoom: false });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      L.marker([lat, lng], { icon: redIcon, title: name })
        .addTo(map)
        .bindPopup(`
          <div style="font-family:sans-serif;min-width:200px;padding:4px">
            <strong style="color:${BRAND.blue600};font-size:14px">${escapeHtml(name)}</strong><br>
            <span style="color:${BRAND.body};font-size:12px">Koumé-Bonis, Bertoua<br>East Region, Cameroon</span><br>
            <a href="${telHref(phone)}" style="color:${BRAND.blue600};font-size:12px;font-weight:600">${escapeHtml(phone)}</a><br>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener noreferrer"
               style="display:inline-block;margin-top:6px;background:${BRAND.blue600};color:white;padding:4px 10px;border-radius:4px;font-size:11px;text-decoration:none">
              Get Directions
            </a>
          </div>`)
        .openPopup();
    })();
    return () => { cancelled = true; map?.remove(); map = null; };
  }, [lat, lng, phone, name]);

  return (
    <>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div ref={container} role="region" aria-label="Map showing Hope Clinic Koumé"
        style={{ height: '450px', width: '100%', borderRadius: '16px', overflow: 'hidden', position: 'relative', zIndex: 0 }} />
    </>
  );
}
