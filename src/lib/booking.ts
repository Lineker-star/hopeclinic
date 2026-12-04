/**
 * Booking rules shared by the booking page (client) and the booking API (server).
 * Times are clinic-local: Bertoua, Cameroon (Africa/Douala, UTC+1, no DST).
 */

export const CLINIC_TZ = 'Africa/Douala';
export const CLINIC_UTC_OFFSET_HOURS = 1;

export const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
] as const;

/** Bookings accepted per time slot across all doctors ("any doctor" included). */
export const SLOT_CAPACITY = 3;
/** A slot for today must start at least this many minutes from now. */
export const MIN_LEAD_MINUTES = 30;
/** How far ahead patients can book. */
export const MAX_DAYS_AHEAD = 90;
/** Statuses that occupy a slot. */
export const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED', 'RESCHEDULED'] as const;

/**
 * Booking rules editable in Admin → Schedule (stored in site_settings.booking_rules).
 * The server is authoritative; the booking page uses the public part for hints.
 */
export interface BookingRules {
  slots: string[];                 // HH:MM, clinic time
  slot_capacity: number;           // bookings per slot, all doctors
  open_days: number[];             // 0 = Sunday … 6 = Saturday
  closed_dates: { date: string; label: string }[];
  doctor_leave: { doctor_id: string; doctor_name?: string; from: string; to: string; note?: string }[];
  department_daily_limits: Record<string, number>; // department_id → max bookings per day (0 = no limit)
  daily_limit: number;             // max bookings per day overall (0 = no limit)
  max_days_ahead: number;
  min_lead_minutes: number;
  enforce_doctor_days: boolean;    // block a named doctor outside their consultation days
}

export const DEFAULT_BOOKING_RULES: BookingRules = {
  slots: [...TIME_SLOTS],
  slot_capacity: SLOT_CAPACITY,
  open_days: [1, 2, 3, 4, 5, 6],
  closed_dates: [],
  doctor_leave: [],
  department_daily_limits: {},
  daily_limit: 0,
  max_days_ahead: MAX_DAYS_AHEAD,
  min_lead_minutes: MIN_LEAD_MINUTES,
  enforce_doctor_days: false,
};

const isHHMM = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isISODate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const clampInt = (v: unknown, min: number, max: number, dflt: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

/** Merge stored rules with defaults and drop anything malformed. */
export function normalizeRules(raw: unknown): BookingRules {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<BookingRules>;
  const d = DEFAULT_BOOKING_RULES;
  const slots = Array.isArray(r.slots) ? [...new Set(r.slots.filter(isHHMM))].sort() : d.slots;
  const open = Array.isArray(r.open_days) ? [...new Set(r.open_days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort() : d.open_days;
  return {
    slots: slots.length ? slots : d.slots,
    slot_capacity: clampInt(r.slot_capacity, 1, 50, d.slot_capacity),
    open_days: open,
    closed_dates: Array.isArray(r.closed_dates)
      ? r.closed_dates.filter(c => c && isISODate(c.date)).map(c => ({ date: c.date, label: String(c.label ?? '').slice(0, 80) }))
      : [],
    doctor_leave: Array.isArray(r.doctor_leave)
      ? r.doctor_leave.filter(l => l && typeof l.doctor_id === 'string' && isISODate(l.from) && isISODate(l.to) && l.from <= l.to)
          .map(l => ({ doctor_id: l.doctor_id, doctor_name: String(l.doctor_name ?? '').slice(0, 120), from: l.from, to: l.to, note: String(l.note ?? '').slice(0, 120) }))
      : [],
    department_daily_limits: Object.fromEntries(
      Object.entries(r.department_daily_limits && typeof r.department_daily_limits === 'object' ? r.department_daily_limits : {})
        .map(([k, v]) => [k, clampInt(v, 0, 500, 0)]).filter(([, v]) => (v as number) > 0),
    ),
    daily_limit: clampInt(r.daily_limit, 0, 1000, 0),
    max_days_ahead: clampInt(r.max_days_ahead, 1, 365, d.max_days_ahead),
    min_lead_minutes: clampInt(r.min_lead_minutes, 0, 24 * 60, d.min_lead_minutes),
    enforce_doctor_days: Boolean(r.enforce_doctor_days),
  };
}

/** The part of the rules the booking page may see. */
export const publicRules = (r: BookingRules) => ({
  slots: r.slots, open_days: r.open_days, closed_dates: r.closed_dates, max_days_ahead: r.max_days_ahead, min_lead_minutes: r.min_lead_minutes,
});
export type PublicBookingRules = ReturnType<typeof publicRules>;

const DAY_NAMES = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/** Current date (YYYY-MM-DD) and time (HH:MM) at the clinic. */
export function clinicNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

export function addDaysISO(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const dayOfWeek = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** True when the slot has already started (or starts too soon) at the clinic. */
export function isSlotPast(date: string, time: string, now = new Date(), leadMinutes = MIN_LEAD_MINUTES) {
  const c = clinicNow(now);
  if (date < c.date) return true;
  if (date > c.date) return false;
  return toMinutes(time) < toMinutes(c.time) + leadMinutes;
}

type DateRules = Pick<BookingRules, 'open_days' | 'closed_dates' | 'max_days_ahead'>;

/** Reason a date can't be booked, or null when it's bookable. */
export function dateProblem(date: string, now = new Date(), rules: DateRules = DEFAULT_BOOKING_RULES): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T12:00:00Z`).getTime())) return 'Please choose a date';
  const today = clinicNow(now).date;
  if (date < today) return 'The appointment date must be today or later';
  if (date > addDaysISO(today, rules.max_days_ahead)) return `Appointments can be booked up to ${rules.max_days_ahead} days ahead`;
  const closed = rules.closed_dates.find(c => c.date === date);
  if (closed) return `The clinic is closed for consultations on this day${closed.label ? ` (${closed.label})` : ''}. Emergencies are still received 24/7.`;
  const dow = dayOfWeek(date);
  if (!rules.open_days.includes(dow)) return `The clinic is closed on ${DAY_NAMES[dow]} for consultations (emergencies 24/7)`;
  return null;
}

/* ── Calendar helpers ── */

/** Clinic-local date + time → UTC stamp for calendars, e.g. 20261205T083000Z. */
function utcStamp(date: string, time: string, plusMinutes = 0) {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h - CLINIC_UTC_OFFSET_HOURS, mi + plusMinutes));
  return t.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export interface CalendarEvent { reference: string; date: string; time: string; title: string; details: string; location: string }

export function googleCalendarUrl(e: CalendarEvent) {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${utcStamp(e.date, e.time)}/${utcStamp(e.date, e.time, 30)}`,
    details: e.details,
    location: e.location,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function buildIcs(e: CalendarEvent) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hope Clinic Koume//Booking//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.reference}@hopeclinic.koume.org`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART:${utcStamp(e.date, e.time)}`,
    `DTEND:${utcStamp(e.date, e.time, 30)}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(e.details)}`,
    `LOCATION:${icsText(e.location)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcs(e: CalendarEvent) {
  const blob = new Blob([buildIcs(e)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hope-clinic-${e.reference}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const CLINIC_LOCATION = 'Hope Clinic Koumé, Koumé-Bonis, Bertoua, Cameroon';
