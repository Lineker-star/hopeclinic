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
export function isSlotPast(date: string, time: string, now = new Date()) {
  const c = clinicNow(now);
  if (date < c.date) return true;
  if (date > c.date) return false;
  return toMinutes(time) < toMinutes(c.time) + MIN_LEAD_MINUTES;
}

/** Reason a date can't be booked, or null when it's bookable. */
export function dateProblem(date: string, now = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T12:00:00Z`).getTime())) return 'Please choose a date';
  const today = clinicNow(now).date;
  if (date < today) return 'The appointment date must be today or later';
  if (date > addDaysISO(today, MAX_DAYS_AHEAD)) return `Appointments can be booked up to ${MAX_DAYS_AHEAD} days ahead`;
  if (dayOfWeek(date) === 0) return 'The clinic is closed on Sundays for consultations (emergencies 24/7)';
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
