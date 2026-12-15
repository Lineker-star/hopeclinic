import test from 'node:test';
import assert from 'node:assert/strict';
import { applyWords, flatten, template, words } from '../src/lib/page-words.ts';
import { normalizePage } from '../src/lib/home-content.ts';
import { PAGES } from '../src/lib/pages.ts';
import { BK } from '../src/lib/i18n-booking.ts';
import { APP } from '../src/lib/app-i18n.ts';

const EN = { title: 'Book', steps: ['One', 'Two'], status: { OK: 'Fine' }, slots: (n: number) => `${n} slot${n === 1 ? '' : 's'}`, hello: (h: number) => (h < 12 ? 'Morning' : 'Evening') };
const FR = { title: 'Réserver', steps: ['Un', 'Deux'], status: { OK: 'Bien' }, slots: (n: number) => `${n} créneau${n > 1 ? 'x' : ''}`, hello: () => 'Bonjour' };

test('Words: strings, lists, objects and functions with values become fields', () => {
  assert.deepEqual(flatten(EN).map(([k]) => k), ['title', 'steps.0', 'steps.1', 'status.OK', 'slots']);
  assert.equal(template(EN.slots), '{1} slots');
  assert.equal(template(EN.hello), null); // no value to show: stays in code
  const s = words('x', 'X', '', EN, FR);
  assert.equal(s.fields.length, 5);
  assert.equal((s.defaults.fr as Record<string, string>)['steps.1'], 'Deux');
});

test('Words: unchanged texts keep the code (plurals), changed ones replace it, emptied ones fall back', () => {
  const saved: Record<string, string> = { title: 'Take a visit', 'steps.0': '', slots: '{1} slots' };
  const t = applyWords(EN, p => saved[p]);
  assert.equal(t.title, 'Take a visit');
  assert.equal(t.steps[0], 'One');
  assert.equal(t.slots(1), '1 slot'); // the same template: the code with its plural rule
  const t2 = applyWords(EN, p => (p === 'slots' ? '{1} free times' : undefined));
  assert.equal(t2.slots(3), '3 free times');
  assert.equal(t2.hello(9), 'Morning');
});

test('Words: every page made of words keeps all its French', () => {
  const booking = normalizePage(PAGES.booking.sections, null).sections.booking_form;
  const fr = booking.fr as Record<string, string>;
  for (const [k, v] of flatten(BK.fr)) assert.equal(fr[k], v, k);
  const app = normalizePage(PAGES.app.sections, null).sections.app_main;
  assert.equal((app.fr as Record<string, string>).installTitle, APP.fr.installTitle);
  // nothing is cut by the length limits
  for (const id of ['booking', 'tracker', 'feedback', 'privacy', 'app', 'visits', 'more', 'article', 'doctor'] as const) {
    const def = PAGES[id].sections[0];
    const c = normalizePage(PAGES[id].sections, null).sections[def.id];
    for (const [k, v] of Object.entries(def.defaults)) if (typeof v === 'string') assert.equal(c[k], v, `${id} ${k}`);
  }
});
