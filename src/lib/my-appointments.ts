'use client';
/**
 * "My appointments": bookings remembered on this device (localStorage), kept in sync
 * with the server through the tracker API. Tabs and the service worker announce
 * changes on the "hc-appointments" BroadcastChannel so every open window refreshes.
 */
import { useCallback, useEffect, useState } from 'react';

export interface SavedAppointment {
  reference: string;
  email: string;
  date: string;            // YYYY-MM-DD
  time: string;            // HH:MM
  status: string;
  label?: string;          // service / doctor
  notify?: boolean;        // push notifications on for this booking
  updatedAt?: string;
}

const KEY = 'hc_my_appointments';
const CHANNEL = 'hc-appointments';

export function loadAppointments(): SavedAppointment[] {
  if (typeof window === 'undefined') return [];
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function store(list: SavedAppointment[]) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30)));
  try { new BroadcastChannel(CHANNEL).postMessage({ type: 'changed' }); } catch { /* old browsers */ }
  window.dispatchEvent(new Event('hc-appointments'));
}

export function saveAppointment(a: SavedAppointment) {
  const list = loadAppointments().filter(x => x.reference !== a.reference);
  const prev = loadAppointments().find(x => x.reference === a.reference);
  store([{ ...prev, ...a }, ...list]);
}

export function patchAppointment(reference: string, patch: Partial<SavedAppointment>) {
  store(loadAppointments().map(x => (x.reference === reference ? { ...x, ...patch } : x)));
}

export function removeAppointment(reference: string) {
  store(loadAppointments().filter(x => x.reference !== reference));
}

const ACTIVE = ['PENDING', 'CONFIRMED', 'RESCHEDULED'];
const todayISO = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10); // clinic time (UTC+1)

/** The soonest active appointment today or later. */
export function nextAppointment(list: SavedAppointment[]) {
  const today = todayISO();
  return list.filter(a => ACTIVE.includes(a.status) && a.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] ?? null;
}

/** Upcoming (active, today or later, soonest first) and past/cancelled (newest first). */
export function splitUpcoming(list: SavedAppointment[]) {
  const today = todayISO();
  const sorted = [...list].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const upcoming = sorted.filter(a => ACTIVE.includes(a.status) && a.date >= today).reverse();
  return { upcoming, past: sorted.filter(a => !upcoming.includes(a)) };
}

/** Fetch the live status of one booking. Returns null when not found. */
export async function fetchStatus(reference: string, email: string) {
  const res = await fetch('/api/appointments/lookup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, email }), cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<{ reference_number: string; appointment_date: string; appointment_time: string; status: string }>;
}

/** Refresh every saved booking from the server (skips quietly when offline). */
export async function syncAppointments() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  const list = loadAppointments();
  let changed = false;
  await Promise.all(list.map(async a => {
    try {
      const s = await fetchStatus(a.reference, a.email);
      if (!s) return;
      const next = { status: s.status, date: s.appointment_date, time: String(s.appointment_time).slice(0, 5), updatedAt: new Date().toISOString() };
      if (next.status !== a.status || next.date !== a.date || next.time !== a.time) changed = true;
      Object.assign(a, next);
    } catch { /* keep the last known status */ }
  }));
  store(list);
  return changed;
}

/** React hook: the saved list, live across tabs, push messages and focus. */
export function useMyAppointments() {
  const [list, setList] = useState<SavedAppointment[]>([]);
  const [syncing, setSyncing] = useState(false);
  const reload = useCallback(() => setList(loadAppointments()), []);
  const sync = useCallback(async () => {
    setSyncing(true);
    try { await syncAppointments(); } finally { setSyncing(false); reload(); }
  }, [reload]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load device storage after mount
    reload();
    let ch: BroadcastChannel | null = null;
    try { ch = new BroadcastChannel(CHANNEL); ch.onmessage = () => reload(); } catch { /* ignore */ }
    const onPush = (e: MessageEvent) => { if (e.data?.type === 'push' && e.data.payload?.refresh) sync(); };
    const onVisible = () => { if (document.visibilityState === 'visible') sync(); };
    window.addEventListener('hc-appointments', reload);
    navigator.serviceWorker?.addEventListener('message', onPush);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('hc-refresh', sync);
    sync();
    return () => {
      ch?.close();
      window.removeEventListener('hc-appointments', reload);
      navigator.serviceWorker?.removeEventListener('message', onPush);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('hc-refresh', sync);
    };
  }, [reload, sync]);

  return { list, syncing, sync };
}
