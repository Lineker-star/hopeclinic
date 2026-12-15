import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePage } from '../src/lib/home-content.ts';
import { NETWORK_KEYS, networkChoices } from '../src/lib/more-pages.ts';
import { PAGES } from '../src/lib/pages.ts';

test('Network: five colour keys by default, Outreach included, with their French', () => {
  const c = normalizePage(PAGES.network.sections, null).sections;
  const keys = c.network_map.keys as { status: string; color: string; fr?: { label: string } }[];
  assert.deepEqual(keys.map(k => k.status), ['ACTIVE', 'PLANNED', 'IN_CONSTRUCTION', 'HISTORICAL', 'OUTREACH']);
  assert.equal(keys[4].fr?.label, 'Occasionnel / Itinérant');
  assert.equal(NETWORK_KEYS.length, 5);
});

test('Network: a colour must be a #RRGGBB code; a key and a region added in the editor become choices for the clinics', () => {
  const c = normalizePage(PAGES.network.sections, { sections: {
    network_map: { keys: [{ status: 'MISSION', label: 'Mission trip', color: '#12ab34' }, { status: 'X', label: 'Bad', color: 'red' }] },
    network_list: { regions: [{ region: 'Europe', title: 'Europe' }] },
  } }).sections;
  const keys = c.network_map.keys as { color: string }[];
  assert.equal(keys[0].color, '#12AB34');
  assert.equal(keys[1].color, '#1769E0');
  const ch = networkChoices(c);
  assert.deepEqual(ch.status[0], ['MISSION', 'Mission trip']);
  assert.deepEqual(ch.region, [['Europe', 'Europe']]);
  // Nothing saved yet: the original choices
  assert.equal(networkChoices(undefined).status.length, 5);
});
