import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_DEFAULTS, BLOCK_FIELDS, PAGE_SECTIONS, SECTIONS, cleanImage, cleanLink, homeSummary, legacySettings, newId, isBlockId, normalizeHome, normalizeObj, parseFigure, resolveHome, videoEmbed, type Obj,
} from '../src/lib/home-content.ts';

test('nothing saved: the original homepage, complete and stable', () => {
  const c = normalizeHome(null);
  assert.deepEqual(c.layout.map(l => l.id), PAGE_SECTIONS);
  assert.ok(c.layout.every(l => l.on));
  assert.equal(c.sections.hero.title, 'Quality Medical Care at Our Modern Clinic');
  assert.deepEqual(normalizeHome(c), c);
  assert.deepEqual(normalizeHome(JSON.parse(JSON.stringify(c))), c);
});

test('the defaults in the schema all pass its own checks', () => {
  for (const s of SECTIONS) for (const [k, v] of Object.entries(s.defaults)) {
    if (k === 'fr') continue;
    const out = normalizeObj(s.fields, undefined, s.defaults)[k];
    if (Array.isArray(v)) assert.equal((out as unknown[]).length, v.length, `${s.id}.${k}`); else assert.equal(out, v, `${s.id}.${k}`);
  }
});

test('older settings are used until the first publication, then only home_page', () => {
  const old = { home_hero: { title: 'Old title', cta1: 'Go' }, home_hero_images: [{ url: '/b.webp', is_active: false, order_index: 1 }, { url: '/a.webp', is_active: true, order_index: 0 }], home_stats: [{ value: '17', label: 'Clinics' }] };
  const c = resolveHome(old);
  assert.equal(c.sections.hero.title, 'Old title');
  assert.deepEqual((c.sections.hero.images as Obj[]).map(i => [i.url, i.on]), [['/a.webp', true], ['/b.webp', false]]);
  assert.deepEqual(c.sections.stats.items, [{ value: '17', label: 'Clinics' }]);
  assert.equal(resolveHome({ ...old, home_page: { sections: { hero: { title: 'New' } } } }).sections.hero.title, 'New');
  // Written back and read again: same banner and figures
  const back = resolveHome(Object.fromEntries(legacySettings(c).map(x => [x.key, x.value])));
  assert.deepEqual(back.sections.hero.images, c.sections.hero.images);
  assert.deepEqual(back.sections.stats, c.sections.stats);
});

test('an emptied text or list stays empty', () => {
  const c = normalizeHome({ sections: { hero: { subtitle: '', buttons: [] } } });
  assert.equal(c.sections.hero.subtitle, '');
  assert.deepEqual(c.sections.hero.buttons, []);
});

test('dangerous links and pictures are refused', () => {
  for (const bad of ['javascript:alert(1)', ' JavaScript:x', 'data:text/html,x', '//evil.com', '/\\evil.com', 'vbscript:x', 'https://a.com/"onload=']) assert.equal(cleanLink(bad), '', bad);
  for (const bad of ['javascript:x', 'http://a.com/a.png', '//a.com/a.png', 'data:image/svg+xml,x', '/a.png");x']) assert.equal(cleanImage(bad), '', bad);
  assert.equal(cleanLink('/booking'), '/booking');
  assert.equal(cleanLink('www.mercyworks.site'), 'https://www.mercyworks.site');
  assert.equal(cleanLink('tel:+237 650 441 422'), 'tel:+237 650 441 422');
  assert.equal(cleanImage('/images/ZTF Image 02.png'), '/images/ZTF Image 02.png');
});

test('order: kept, no unknown or repeated sections, new sections take their place', () => {
  const id = 'b-abcd12';
  const c = normalizeHome({ layout: [{ id: 'cta', on: true }, { id: 'hero', on: false }, { id: 'hero', on: true }, { id: 'header', on: true }, { id: 'x' }, { id, on: true }], blocks: { [id]: { kind: 'faq', title: 'Q', items: [{ title: 'a', bad: 1 }] }, '__proto__x': {}, 'b-!!': {} } });
  assert.equal(c.layout.length, PAGE_SECTIONS.length + 1);
  assert.equal(c.layout.find(l => l.id === 'hero')!.on, false);
  assert.ok(c.layout.findIndex(l => l.id === 'cta') < c.layout.findIndex(l => l.id === 'hero'));
  assert.deepEqual(Object.keys(c.blocks), [id]);
  assert.equal('bad' in (c.blocks[id].items as Obj[])[0], false);
  for (let i = 0; i < 50; i++) assert.ok(isBlockId(newId()));
});

test('French texts are kept only where they are filled in and translatable', () => {
  const c = normalizeHome({ sections: { hero: { title: 'A', fr: { title: 'B', subtitle: '  ', images: 'x', hack: 'y' } } } });
  assert.deepEqual(c.sections.hero.fr, { title: 'B' });
});

test('block values are limited to what the block allows', () => {
  const b = normalizeObj(BLOCK_FIELDS, { kind: 'script', columns: 99, theme: 'red', title: 'a'.repeat(5000) }, BLOCK_DEFAULTS);
  assert.equal(b.kind, 'text'); assert.equal(b.columns, 4); assert.equal(b.theme, 'white');
  assert.ok(String(b.title).length <= 300);
});

test('figures and videos', () => {
  assert.deepEqual(parseFigure('68,791+'), { before: '', n: 68791, after: '+' });
  assert.equal(parseFigure('24/7'), null);
  assert.equal(parseFigure('4.8'), null);
  assert.equal(videoEmbed('https://youtu.be/dQw4w9WgXcQ?t=3')!.src, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(videoEmbed('https://www.youtube.com/watch?app=x&v=dQw4w9WgXcQ')!.kind, 'frame');
  assert.equal(videoEmbed('https://evil.com/x'), null);
});

test('the assistant reads the figures and shown blocks, not hidden ones', () => {
  const c = normalizeHome({ layout: [{ id: 'b-aaaa11', on: true }, { id: 'b-bbbb22', on: false }], blocks: { 'b-aaaa11': { title: 'Free screening' }, 'b-bbbb22': { title: 'Secret' } } });
  const s = homeSummary(c).join('\n');
  assert.match(s, /68,791 Patients/); assert.match(s, /Free screening/); assert.doesNotMatch(s, /Secret/);
});
