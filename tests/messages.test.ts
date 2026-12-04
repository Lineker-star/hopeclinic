import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frMessage, localizeMessage, patientLang, localePrefix } from '../src/lib/i18n-booking.ts';
import { toE164, smsText } from '../src/lib/sms.ts';

test('server messages are translated to French', () => {
  assert.equal(frMessage('This day is fully booked. Please choose another date.'), 'Cette journée est complète. Choisissez une autre date.');
  assert.match(frMessage('The clinic is closed on Sundays for consultations (emergencies 24/7)'), /fermée le dimanche/);
  assert.match(frMessage('The clinic is closed for consultations on this day (Christmas). Emergencies are still received 24/7.'), /\(Christmas\)/);
  assert.match(frMessage('Appointments can be booked up to 60 days ahead'), /60 jours/);
  assert.match(frMessage('Dr. Ngo is already booked at 09:30. Please choose another time.'), /Dr\. Ngo est déjà réservé à 09:30/);
  assert.match(frMessage('Enter the transaction ID from your confirmation SMS'), /identifiant de transaction/);
  // Unknown messages pass through unchanged
  assert.equal(frMessage('Something else'), 'Something else');
  assert.equal(localizeMessage('en', 'This day is fully booked'), 'This day is fully booked');
});

test('locale helpers', () => {
  assert.equal(patientLang('fr'), 'fr');
  assert.equal(patientLang('es'), 'en');
  assert.equal(patientLang(undefined), 'en');
  assert.equal(localePrefix('fr'), '/fr');
  assert.equal(localePrefix('en'), '');
});

test('toE164 normalises Cameroon numbers', () => {
  assert.equal(toE164('650 44 14 22'), '+237650441422');
  assert.equal(toE164('+237 650-441-422'), '+237650441422');
  assert.equal(toE164('00237650441422'), '+237650441422');
  assert.equal(toE164('237650441422'), '+237650441422');
  assert.equal(toE164('+33 6 12 34 56 78'), '+33612345678');
  assert.equal(toE164('12345'), null);
  assert.equal(toE164(''), null);
  assert.equal(toE164(null), null);
});

test('SMS texts fit in two segments and use the patient language', () => {
  const b = { reference_number: 'HCK-20261205-ABCD', appointment_date: '2026-12-05', appointment_time: '09:30' };
  for (const kind of ['received', 'CONFIRMED', 'CANCELLED', 'RESCHEDULED', 'reminder'] as const) {
    const en = smsText(kind, { ...b, lang: 'en' });
    const fr = smsText(kind, { ...b, lang: 'fr' });
    assert.ok(en.includes(b.reference_number) && fr.includes(b.reference_number), kind);
    assert.ok(en.length <= 306 && fr.length <= 268, `${kind} too long`);
  }
  assert.match(smsText('CONFIRMED', { ...b, lang: 'fr' }), /CONFIRMÉ/);
  assert.match(smsText('reminder', { ...b, lang: 'fr' }), /\/fr\/dashboard/);
});
