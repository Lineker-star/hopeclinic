import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutSummary, legacyAbout, resolveAbout } from '../src/lib/about-content.ts';
import { PAGES } from '../src/lib/pages.ts';
import { PUBLIC_SETTING_KEYS } from '../src/lib/site-settings.ts';
import { normalizeObj, type Obj } from '../src/lib/home-content.ts';

const old = { home_about_page: { mission: 'M', vision: 'V', our_story: 'Founded in 2015.', core_values: ['Faith'], stats: [{ value: '78,791', label: 'Patients' }] } };

test('About page: the texts saved before are kept', () => {
  const c = resolveAbout(old);
  assert.equal(c.sections.about_mission.text, 'M');
  assert.match(String(c.sections.about_story.text), /^At Hope Clinic.*\n\nFounded in 2015\.$/s);
  assert.deepEqual(c.sections.about_stats.items, [{ value: '78,791', label: 'Patients' }]);
  assert.deepEqual(c.sections.about_story.values, [{ text: 'Faith' }]);
  assert.equal((resolveAbout(null).sections.about_stats.items as Obj[]).length, 10);
  // Written back with a publication, then read again: nothing doubled
  const back = resolveAbout(Object.fromEntries(legacyAbout(c).map(x => [x.key, x.value])));
  assert.deepEqual(back.sections.about_story, c.sections.about_story);
});

test('every edited page: the original content passes its own checks', () => {
  for (const s of Object.values(PAGES).flatMap(p => p.sections)) {
    const out = normalizeObj(s.fields, undefined, s.defaults);
    for (const [k, v] of Object.entries(s.defaults)) if (!Array.isArray(v) || !v.length) assert.deepEqual(out[k], v, `${s.id}.${k}`);
      else (out[k] as Obj[]).forEach((x, i) => { assert.equal((out[k] as Obj[]).length, v.length); for (const [a, b] of Object.entries(v[i])) assert.deepEqual(x[a], b, `${s.id}.${k}[${i}].${a}`); });
  }
});

test('every edited page: own section names, content public, versions private', () => {
  const ids = Object.values(PAGES).flatMap(p => p.sections.map(s => s.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const p of Object.values(PAGES)) {
    assert.ok((PUBLIC_SETTING_KEYS as readonly string[]).includes(p.setting));
    assert.ok(!(PUBLIC_SETTING_KEYS as readonly string[]).includes(p.history));
    const c = p.resolve(null);
    assert.deepEqual(p.normalize(JSON.parse(JSON.stringify(c))), c);
  }
});

test('the assistant reads the shown sections only', () => {
  const c = resolveAbout(old);
  assert.match(aboutSummary(c).join('\n'), /78,791 Patients/);
  c.layout = c.layout.map(l => (l.id === 'about_stats' ? { ...l, on: false } : l));
  assert.doesNotMatch(aboutSummary(c).join('\n'), /78,791/);
});
