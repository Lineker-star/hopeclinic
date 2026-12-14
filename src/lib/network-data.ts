import type { HopeClinicLocation } from '@/types';
import { hopeClinicLocations } from '@/data/hope-clinics';
import { fetchList } from './public-api';

export type ClinicLocation = HopeClinicLocation & { phone?: string; address?: string; isHq?: boolean; name_translations?: unknown; description_translations?: unknown };

export function mapClinic(r: Record<string, unknown>): ClinicLocation {
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? ''),
    city: String(r.city ?? ''),
    country: String(r.country ?? ''),
    region: (r.region ?? 'Africa') as HopeClinicLocation['region'],
    latitude: Number(r.latitude ?? 0),
    longitude: Number(r.longitude ?? 0),
    status: (r.status ?? 'ACTIVE') as HopeClinicLocation['status'],
    yearFounded: (r.year_founded ?? r.yearFounded) as number | undefined,
    description: (r.description as string) || undefined,
    // Admin saves photo_url; older rows use image_url
    imageUrl: ((r.photo_url ?? r.image_url ?? r.imageUrl) as string) || undefined,
    phone: (r.phone as string) || undefined,
    address: (r.address as string) || undefined,
    name_translations: r.name_translations,
    description_translations: r.description_translations,
    isHq: Boolean(r.is_hq) || String(r.name ?? '').includes('(HQ)'),
  };
}

export const SEED_CLINICS: ClinicLocation[] = hopeClinicLocations.map(c => ({ ...c, isHq: c.name.includes('(HQ)') }));

/** Live locations from the CMS, or the built-in list when unavailable/empty. */
export async function fetchClinics(): Promise<ClinicLocation[]> {
  const rows = await fetchList<Record<string, unknown>>('hope_clinic_locations');
  const live = (rows ?? []).map(mapClinic).filter(c => Number.isFinite(c.latitude) && Number.isFinite(c.longitude));
  return live.length ? live : SEED_CLINICS;
}
