import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePublicity, normalizeSettings, pubPhase, clinicToday, matchesTarget, sortPublicities, dueByFrequency, newPublicity, themeOf,
} from '../src/lib/publicity.ts';

const ad = (over: Record<string, unknown> = {}) => normalizePublicity({ id: 'a', status: 'active', start_date: '2026-12-06', end_date: '2026-12-10', ...over });

test('clinicToday uses Cameroon time (UTC+1)', () => {
  assert.equal(clinicToday(new Date('2026-12-07T23:30:00Z')), '2026-12-08');
  assert.equal(clinicToday(new Date('2026-12-07T22:30:00Z')), '2026-12-07');
});

test('phase follows status and dates', () => {
  assert.equal(pubPhase(ad(), '2026-12-08'), 'live');
  assert.equal(pubPhase(ad(), '2026-12-10'), 'live');
  assert.equal(pubPhase(ad(), '2026-12-11'), 'ended');
  assert.equal(pubPhase(ad(), '2026-12-05'), 'scheduled');
  assert.equal(pubPhase(ad({ rules: { promote_before_days: 3 } }), '2026-12-03'), 'promoting');
  assert.equal(pubPhase(ad({ rules: { promote_before_days: 3 } }), '2026-12-02'), 'scheduled');
  assert.equal(pubPhase(ad({ status: 'paused' }), '2026-12-08'), 'paused');
  assert.equal(pubPhase(ad({ status: 'draft' }), '2026-12-08'), 'draft');
  assert.equal(pubPhase(ad({ start_date: null, end_date: null }), '2030-01-01'), 'live');
});

test('normalisation rejects bad values', () => {
  const p = normalizePublicity({ status: 'hacked', design: { layout: 'evil', theme: 'nope', accent: 'red; x' }, rules: { delay_seconds: -5, frequency: 'x' }, start_date: '12/06/2026' });
  assert.equal(p.status, 'draft');
  assert.equal(p.design.layout, 'split');
  assert.equal(p.design.theme, 'royal');
  assert.equal(p.design.accent, '');
  assert.equal(p.rules.delay_seconds, 0);
  assert.equal(p.rules.frequency, 'session');
  assert.equal(p.start_date, null);
  assert.equal(themeOf({ theme: 'royal', accent: '#123456' }).accent, '#123456');
});

test('targeting by page, audience, device and language', () => {
  const ctx = { path: '/', locale: 'fr', app: false, mobile: true };
  assert.ok(matchesTarget(ad(), ctx));
  assert.ok(!matchesTarget(ad(), { ...ctx, path: '/booking' }));
  assert.ok(matchesTarget(ad({ rules: { exclude_booking: false } }), { ...ctx, path: '/booking' }));
  assert.ok(!matchesTarget(ad({ rules: { pages: 'home' } }), { ...ctx, path: '/services' }));
  assert.ok(matchesTarget(ad({ rules: { pages: 'custom', page_paths: ['services'] } }), { ...ctx, path: '/services/x' }));
  assert.ok(!matchesTarget(ad({ rules: { pages: 'custom', page_paths: ['/services'] } }), { ...ctx, path: '/' }));
  assert.ok(!matchesTarget(ad({ rules: { audience: 'app' } }), ctx));
  assert.ok(!matchesTarget(ad({ rules: { device: 'desktop' } }), ctx));
  assert.ok(!matchesTarget(ad({ rules: { language: 'en' } }), ctx));
  assert.ok(!matchesTarget(ad(), { ...ctx, path: '/admin-hck-2025' }));
});

test('order: priority first, then the one ending soonest', () => {
  const list = sortPublicities([ad({ id: '1', name: 'b', priority: 20 }), ad({ id: '2', name: 'a', priority: 10, end_date: '2026-12-20' }), ad({ id: '3', name: 'c', priority: 10, end_date: '2026-12-09' })]);
  assert.deepEqual(list.map(x => x.id), ['3', '2', '1']);
});

test('frequency', () => {
  const now = 1_000_000_000_000;
  assert.ok(dueByFrequency('session', { local: null, session: null }));
  assert.ok(!dueByFrequency('session', { local: null, session: '1' }));
  assert.ok(!dueByFrequency('once', { local: '1', session: null }));
  assert.ok(dueByFrequency('daily', { local: String(now - 2 * 86_400_000), session: null }, now));
  assert.ok(!dueByFrequency('daily', { local: String(now - 3_600_000), session: null }, now));
  assert.ok(dueByFrequency('always', { local: '1', session: '1' }));
});

test('settings and templates are valid', () => {
  assert.equal(normalizeSettings({ mode: 'carousel', gap_seconds: 9999 }).gap_seconds, 600);
  for (const l of ['split', 'flyer', 'fullscreen', 'corner', 'banner'] as const) {
    const p = newPublicity(l, '2026-12-08');
    assert.equal(p.design.layout, l);
    assert.equal(p.end_date, '2026-12-15');
    assert.deepEqual(normalizePublicity(p).design, p.design);
  }
});

test('reminder settings: repeat minutes and main campaign in every round', () => {
  const d = normalizeSettings({});
  assert.equal(d.repeat_minutes, 0);
  assert.equal(d.include_main_campaign, true);
  const s = normalizeSettings({ repeat_minutes: 2, include_main_campaign: false });
  assert.equal(s.repeat_minutes, 2);
  assert.equal(s.include_main_campaign, false);
  assert.equal(normalizeSettings({ repeat_minutes: -5 }).repeat_minutes, 0);
  assert.equal(dueByFrequency('always', { local: '1', session: '1' }), true);
});
