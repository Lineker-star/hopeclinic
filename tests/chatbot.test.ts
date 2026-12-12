import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChatbot, DEFAULT_CHATBOT, matchFaq, looksUrgent, safeHref, tidyAnswer, toPublicChat, fold } from '../src/lib/chatbot.ts';

test('normalizeChatbot fills defaults and clamps bad values', () => {
  const c = normalizeChatbot({ model: 'gpt-4', effort: 'max', daily_limit: 1, retention_days: 99999, name: '   ', faq: [{ q: 'Hours?', a: '24/7' }, { q: '', a: 'x' }, 'junk'] });
  assert.equal(c.model, DEFAULT_CHATBOT.model);
  assert.equal(c.effort, 'low');
  assert.equal(c.daily_limit, 5);
  assert.equal(c.retention_days, 730);
  assert.equal(c.name, DEFAULT_CHATBOT.name);
  assert.deepEqual(c.faq, [{ q: 'Hours?', a: '24/7', lang: 'all', tags: '' }]);
  assert.deepEqual(normalizeChatbot(null), DEFAULT_CHATBOT);
});

test('the public config hides instructions, FAQ and model', () => {
  const p = toPublicChat(normalizeChatbot({ instructions: 'secret', faq: [{ q: 'a', a: 'b' }] }), true) as unknown as Record<string, unknown>;
  assert.equal(p.ai, true);
  for (const k of ['instructions', 'faq', 'model', 'effort']) assert.equal(k in p, false, k);
});

test('fold strips accents and punctuation', () => {
  assert.equal(fold('Réserver un RDV ?'), 'reserver un rdv');
});

test('matchFaq finds the closest admin answer in either language', () => {
  const faq = [
    { q: 'What are your opening hours?', a: 'We are open 24/7.', lang: 'all' as const, tags: 'open time' },
    { q: 'Combien coûte une consultation ?', a: '5000 FCFA.', lang: 'fr' as const, tags: 'prix tarif' },
  ];
  assert.equal(matchFaq('opening hours please', faq, 'en')?.entry.a, 'We are open 24/7.');
  assert.equal(matchFaq('quel est le prix de la consultation', faq, 'fr')?.entry.a, '5000 FCFA.');
  assert.equal(matchFaq('quel est le prix de la consultation', faq, 'en'), null, 'French-only entry is not offered in English');
  assert.equal(matchFaq('tell me a joke', faq, 'en'), null);
});

test('looksUrgent spots red-flag symptoms in English and French', () => {
  assert.equal(looksUrgent('I have chest pain and can’t breathe'), true);
  assert.equal(looksUrgent('Mon bébé a des convulsions'), true);
  assert.equal(looksUrgent('What time do you open?'), false);
});

test('tidyAnswer turns HTML links into Markdown and drops bare phone marks', () => {
  assert.equal(tidyAnswer('Appelez le <a href="tel:+237650441422">+237 650 441 422</a>.'), 'Appelez le [+237 650 441 422](tel:+237650441422).');
  assert.equal(tidyAnswer('Call **650** [tel:+237650441422]. [Call](tel:+237650441422)'), 'Call **650**. [Call](tel:+237650441422)');
  assert.equal(tidyAnswer('a < b, 3 > 2'), 'a < b, 3 > 2');
});

test('safeHref only allows site links, phone numbers and trusted sites', () => {
  assert.equal(safeHref('/booking?department=pediatrics&reason=fever'), '/booking?department=pediatrics&reason=fever');
  assert.equal(safeHref('/fr/doctors'), '/fr/doctors');
  for (const ok of ['/', '/fr', '/en/', '/blog/malaria-101', '/fr/doctors/12-ab', '/#get-the-app', '/api/app/android', '/fr/my-appointments']) assert.equal(safeHref(ok), ok);
  for (const invented of ['/fr/maternite', '/services/emergency', '/frbooking', '/admin-hck-2025']) assert.equal(safeHref(invented), null);
  assert.equal(safeHref('tel:+237 6 99 00 00 00'), 'tel:+237699000000');
  assert.equal(safeHref('https://wa.me/237699000000'), 'https://wa.me/237699000000');
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('//evil.example/x'), null);
  assert.equal(safeHref('https://evil.example/'), null);
});

test('builtinAnswer answers common questions from the clinic details', async () => {
  const { builtinAnswer } = await import('../src/lib/chatbot.ts');
  const c = {
    clinic_name: 'Hope Clinic', emergency_phone: '+237 650 441 422', whatsapp: '237650441422', email: 'x@example.com',
    phones: [{ number: '+237 694 86 66 54', label: 'Appointments' }], address_lines: ['Koumé', 'Bertoua'],
    hours: [{ days: 'Sunday', hours: 'Closed' }], map_lat: 4.5, map_lng: 13.6,
  };
  assert.match(builtinAnswer('How do I book an appointment?', 'en', c) ?? '', /\(\/booking\)/);
  assert.match(builtinAnswer('Comment prendre rendez-vous ?', 'fr', c) ?? '', /\(\/fr\/booking\)/);
  assert.match(builtinAnswer('Are you open on Sunday?', 'en', c) ?? '', /Closed/);
  assert.match(builtinAnswer('Où se trouve la clinique ?', 'fr', c) ?? '', /Koumé, Bertoua/);
  assert.equal(builtinAnswer('Explain how vaccines work', 'en', c), null);
  assert.equal(builtinAnswer('I have no appetite', 'en', c), null);
});

test('engine settings: main engine, fallback and Gemini model are validated', () => {
  const d = normalizeChatbot({});
  assert.equal(d.primary, 'claude');
  assert.equal(d.fallback, true);
  assert.equal(d.gemini_model, 'gemini-3.5-flash-lite');
  const c = normalizeChatbot({ primary: 'gemini', fallback: false, gemini_model: 'models/gemini-3.6-flash' });
  assert.equal(c.primary, 'gemini');
  assert.equal(c.fallback, false);
  assert.equal(c.gemini_model, 'gemini-3.6-flash');
  assert.equal(normalizeChatbot({ primary: 'gpt', gemini_model: '../../x' }).primary, 'claude');
  assert.equal(normalizeChatbot({ gemini_model: '../../x' }).gemini_model, 'gemini-3.5-flash-lite');
});

test('engine order: complete, de-duplicated, follows the old "primary" setting', async () => {
  const { safeBaseUrl } = await import('../src/lib/chatbot.ts');
  assert.deepEqual(normalizeChatbot({}).order, ['claude', 'gemini', 'openrouter', 'custom']);
  assert.deepEqual(normalizeChatbot({ primary: 'gemini' }).order, ['gemini', 'claude', 'openrouter', 'custom']);
  const c = normalizeChatbot({ order: ['openrouter', 'openrouter', 'bogus', 'gemini'] });
  assert.deepEqual(c.order, ['openrouter', 'gemini', 'claude', 'custom']);
  assert.equal(c.primary, 'openrouter');
  assert.equal(normalizeChatbot({ openrouter_model: 'meta-llama/llama-3.3-70b-instruct:free' }).openrouter_model, 'meta-llama/llama-3.3-70b-instruct:free');
  assert.equal(safeBaseUrl('https://router.requesty.ai/v1/'), 'https://router.requesty.ai/v1');
  assert.equal(safeBaseUrl('http://example.com/v1'), null);
  assert.equal(safeBaseUrl('https://localhost:8080/v1'), null);
  assert.equal(safeBaseUrl('https://192.168.1.4/v1'), null);
  assert.equal(normalizeChatbot({ custom: { base_url: 'https://user:pw@x.com/v1', model: 'm' } }).custom.base_url, '');
});

test('known non-answering Gemini models are replaced by the working default', () => {
  assert.equal(normalizeChatbot({ gemini_model: 'gemini-flash-latest' }).gemini_model, 'gemini-3.5-flash-lite');
  assert.equal(normalizeChatbot({ gemini_model: 'models/gemini-3.8-flash' }).gemini_model, 'gemini-3.5-flash-lite');
  assert.equal(normalizeChatbot({ gemini_model: 'gemini-3.1-flash-lite' }).gemini_model, 'gemini-3.1-flash-lite');
});

test('looksUrgent covers the emergency button and suicidal thoughts, also with faith words', async () => {
  const { looksSelfHarm } = await import('../src/lib/chatbot.ts');
  for (const q of ['Emergency', 'Urgence', 'I have chest pain and want to pray instead of going to hospital', 'I want to die', 'J’ai envie de mourir', 'Je veux mettre fin à mes jours']) assert.equal(looksUrgent(q), true, q);
  assert.equal(looksSelfHarm('I want to die'), true);
  assert.equal(looksSelfHarm('Jesus died for us'), false);
  assert.equal(looksUrgent('Pourquoi Jésus est-il mort ?'), false);
});

test('texts saved from an older default follow the new default; the clinic’s own texts stay', () => {
  const c = normalizeChatbot({ suggestions: { en: ['How do I book an appointment?', 'What services do you offer?', 'I have a fever and headache — what should I do?', 'Tell me about the health campaign'], fr: ['Ma question'] }, disclaimer: { en: 'AI assistant — information only, not a medical diagnosis. In an emergency, call the clinic.' } });
  assert.deepEqual(c.suggestions.en, DEFAULT_CHATBOT.suggestions.en);
  assert.deepEqual(c.suggestions.fr, ['Ma question']);
  assert.equal(c.disclaimer.en, DEFAULT_CHATBOT.disclaimer.en);
  assert.equal(c.features.ministry, true);
});

test('source links of the ministry sites are allowed, look-alikes are not', () => {
  assert.equal(safeHref('https://ztffoundation.org/en/about'), 'https://ztffoundation.org/en/about');
  assert.equal(safeHref('https://cmfinternational.org/blog/x-y'), 'https://cmfinternational.org/blog/x-y');
  assert.equal(safeHref('https://cmfinternational.org.evil.example/'), null);
});
