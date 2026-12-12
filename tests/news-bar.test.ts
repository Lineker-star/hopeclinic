import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CAMPAIGN, isExpiredCampaignNews } from '../src/lib/site-settings.ts';

const AD = '🩺 Campagne de Santé — 1 to 10 December 2026 at Koumé-Bertoua · Book online now';
const on = (d: string) => new Date(`${d}T12:00:00`);

test('campaign booking announcements disappear the day after the campaign ends', () => {
  assert.equal(isExpiredCampaignNews(AD, DEFAULT_CAMPAIGN, on('2026-12-10')), false);
  assert.equal(isExpiredCampaignNews(AD, DEFAULT_CAMPAIGN, on('2026-12-11')), true);
});

test('other announcements and campaign recaps stay', () => {
  for (const t of ['🌍 23 Health Campaigns completed | 17,726+ patients reached', 'Campagne de Santé 2026: 900 patients treated. Thank you!', 'Book your check-up online'])
    assert.equal(isExpiredCampaignNews(t, DEFAULT_CAMPAIGN, on('2026-12-12')), false);
});
