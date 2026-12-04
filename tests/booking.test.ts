import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRules, publicRules, clinicNow, addDaysISO, isSlotPast, dateProblem, buildIcs, googleCalendarUrl, DEFAULT_BOOKING_RULES,
} from '../src/lib/booking.ts';

// 2026-12-04 is a Friday. 09:00 UTC = 10:00 in Bertoua (UTC+1).
const NOW = new Date('2026-12-04T09:00:00Z');

test('clinicNow uses Bertoua time (UTC+1)', () => {
  assert.deepEqual(clinicNow(NOW), { date: '2026-12-04', time: '10:00' });
  // 23:30 UTC is already the next day at the clinic
  assert.equal(clinicNow(new Date('2026-12-04T23:30:00Z')).date, '2026-12-05');
});

test('addDaysISO crosses months and years', () => {
  assert.equal(addDaysISO('2026-12-30', 3), '2027-01-02');
  assert.equal(addDaysISO('2027-03-01', -1), '2027-02-28');
});

test('isSlotPast respects the minimum notice', () => {
  assert.equal(isSlotPast('2026-12-03', '16:00', NOW), true);
  assert.equal(isSlotPast('2026-12-05', '08:00', NOW), false);
  assert.equal(isSlotPast('2026-12-04', '10:15', NOW, 30), true);
  assert.equal(isSlotPast('2026-12-04', '10:30', NOW, 30), false);
  assert.equal(isSlotPast('2026-12-04', '10:15', NOW, 0), false);
});

test('dateProblem: past, too far, closed days and weekly closing', () => {
  const rules = { ...DEFAULT_BOOKING_RULES, closed_dates: [{ date: '2026-12-25', label: 'Christmas' }] };
  assert.match(dateProblem('2026-12-03', NOW, rules) ?? '', /today or later/);
  assert.match(dateProblem('2027-06-01', NOW, rules) ?? '', /up to 90 days ahead/);
  assert.match(dateProblem('2026-12-25', NOW, rules) ?? '', /closed for consultations on this day \(Christmas\)/);
  assert.match(dateProblem('2026-12-06', NOW, rules) ?? '', /closed on Sundays/);
  assert.equal(dateProblem('2026-12-05', NOW, rules), null);
  assert.equal(dateProblem('2026-12-04', NOW, rules), null);
  assert.equal(dateProblem('not-a-date', NOW, rules), 'Please choose a date');
});

test('normalizeRules drops malformed values and clamps numbers', () => {
  const r = normalizeRules({
    slots: ['09:00', '08:00', '25:00', 'x', '09:00'],
    slot_capacity: 999,
    open_days: [1, 7, -1, '2'],
    closed_dates: [{ date: '2026-12-25', label: 'Noël' }, { date: 'bad' }],
    doctor_leave: [{ doctor_id: 'd1', from: '2026-12-10', to: '2026-12-01' }, { doctor_id: 'd2', from: '2026-12-01', to: '2026-12-10' }],
    department_daily_limits: { a: 5, b: 0, c: -3 },
    daily_limit: 'abc',
  });
  assert.deepEqual(r.slots, ['08:00', '09:00']);
  assert.equal(r.slot_capacity, 50);
  assert.deepEqual(r.open_days, [1, 2]);
  assert.deepEqual(r.closed_dates, [{ date: '2026-12-25', label: 'Noël' }]);
  assert.equal(r.doctor_leave.length, 1);
  assert.equal(r.doctor_leave[0].doctor_id, 'd2');
  assert.deepEqual(r.department_daily_limits, { a: 5 });
  assert.equal(r.daily_limit, 0);
  assert.deepEqual(normalizeRules(null), DEFAULT_BOOKING_RULES);
});

test('publicRules hides limits and doctor leave', () => {
  const p = publicRules(normalizeRules({ doctor_leave: [{ doctor_id: 'd', from: '2026-12-01', to: '2026-12-02' }], daily_limit: 10 }));
  assert.deepEqual(Object.keys(p).sort(), ['closed_dates', 'max_days_ahead', 'min_lead_minutes', 'open_days', 'slots']);
});

test('calendar exports use UTC and escape text', () => {
  const e = { reference: 'HCK-1', date: '2026-12-05', time: '09:30', title: 'Visit; Hope, Clinic', details: 'Line 1\nLine 2', location: 'Bertoua' };
  const ics = buildIcs(e);
  assert.match(ics, /DTSTART:20261205T083000Z/);
  assert.match(ics, /DTEND:20261205T090000Z/);
  assert.ok(ics.includes(String.raw`SUMMARY:Visit\; Hope\, Clinic`));
  assert.ok(ics.includes(String.raw`DESCRIPTION:Line 1\nLine 2`));
  assert.ok(ics.includes('\r\n'));
  assert.match(googleCalendarUrl(e), /dates=20261205T083000Z%2F20261205T090000Z/);
});
