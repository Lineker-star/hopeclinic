/**
 * Server-side booking checks. Used by the availability endpoint (time picker)
 * and by the booking endpoint, so both always agree.
 */
import { supabaseAdmin } from '@/lib/supabase';
import { isUuid } from '@/lib/admin/crud';
import {
  ACTIVE_STATUSES, normalizeRules, dateProblem, isSlotPast, dayOfWeek, type BookingRules,
} from '@/lib/booking';

let cache: { at: number; rules: BookingRules } | null = null;

/** Booking rules from Admin → Schedule (30-second cache; defaults if unset or unreachable). */
export async function getBookingRules(fresh = false): Promise<BookingRules> {
  if (!fresh && cache && Date.now() - cache.at < 30_000) return cache.rules;
  let raw: unknown = null;
  try {
    const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'booking_rules').maybeSingle();
    raw = data?.value ?? null;
  } catch { /* defaults */ }
  const rules = normalizeRules(raw);
  cache = { at: Date.now(), rules };
  return rules;
}
export const invalidateBookingRules = () => { cache = null; };

export type SlotReason = 'past' | 'full' | 'doctor_busy';
export interface SlotInfo { time: string; available: boolean; reason?: SlotReason; left?: number }
export interface DayAvailability {
  date: string;
  closed: boolean;
  message?: string;
  live: boolean;             // false when the database could not be read
  slots: SlotInfo[];
}

const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function getDayAvailability(
  date: string,
  opts: { doctorId?: string | null; departmentId?: string | null } = {},
  rules?: BookingRules,
): Promise<DayAvailability> {
  const r = rules ?? await getBookingRules();
  const problem = dateProblem(date, new Date(), r);
  if (problem) return { date, closed: true, message: problem, live: true, slots: [] };

  const doctorId = isUuid(opts.doctorId) ? String(opts.doctorId) : null;
  const departmentId = isUuid(opts.departmentId) ? String(opts.departmentId) : null;

  // Doctor on leave / outside consultation days
  if (doctorId) {
    const leave = r.doctor_leave.find(l => l.doctor_id === doctorId && l.from <= date && date <= l.to);
    if (leave) {
      return { date, closed: true, live: true, slots: [], message: `${leave.doctor_name || 'This doctor'} is not available on this date${leave.note ? ` (${leave.note})` : ''}. Choose another date, or "Any available doctor".` };
    }
    if (r.enforce_doctor_days) {
      try {
        const { data: doc } = await supabaseAdmin.from('doctors').select('name, title_prefix, available_days').eq('id', doctorId).maybeSingle();
        const days = Array.isArray(doc?.available_days) ? (doc.available_days as string[]) : [];
        if (doc && days.length && !days.includes(DAY_EN[dayOfWeek(date)])) {
          return { date, closed: true, live: true, slots: [], message: `${doc.title_prefix ?? 'Dr.'} ${doc.name} consults on ${days.join(', ')}. Choose one of those days, or "Any available doctor".` };
        }
      } catch { /* don't block on lookup failure */ }
    }
  }

  const perSlot = new Map<string, { total: number; doctor: boolean }>();
  let dayTotal = 0, deptTotal = 0, live = true;
  try {
    const { data, error } = await supabaseAdmin.from('appointments')
      .select('appointment_time, doctor_id, department_id')
      .eq('appointment_date', date)
      .in('status', [...ACTIVE_STATUSES]);
    if (error) throw error;
    for (const row of data ?? []) {
      const t = String(row.appointment_time).slice(0, 5);
      const cur = perSlot.get(t) ?? { total: 0, doctor: false };
      cur.total += 1;
      if (doctorId && row.doctor_id === doctorId) cur.doctor = true;
      perSlot.set(t, cur);
      dayTotal += 1;
      if (departmentId && row.department_id === departmentId) deptTotal += 1;
    }
  } catch {
    live = false;
  }

  if (live && r.daily_limit > 0 && dayTotal >= r.daily_limit) {
    return { date, closed: true, live, slots: [], message: 'This day is fully booked. Please choose another date.' };
  }
  const deptLimit = departmentId ? r.department_daily_limits[departmentId] ?? 0 : 0;
  if (live && deptLimit > 0 && deptTotal >= deptLimit) {
    return { date, closed: true, live, slots: [], message: 'This service is fully booked on this day. Please choose another date.' };
  }

  const slots: SlotInfo[] = r.slots.map(time => {
    const t = perSlot.get(time);
    if (isSlotPast(date, time, new Date(), r.min_lead_minutes)) return { time, available: false, reason: 'past' };
    if (t?.doctor) return { time, available: false, reason: 'doctor_busy' };
    if ((t?.total ?? 0) >= r.slot_capacity) return { time, available: false, reason: 'full' };
    return { time, available: true, left: r.slot_capacity - (t?.total ?? 0) };
  });
  return { date, closed: false, live, slots };
}
