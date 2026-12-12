'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Star, Loader2, CheckCircle, AlertTriangle, Heart } from 'lucide-react';

const TXT = {
  en: {
    kicker: 'Your opinion', title: 'How was your visit?', hello: (n: string) => `Thank you, ${n}, for trusting Hope Clinic Koumé.`,
    question: 'How would you rate your visit?', labels: ['Very poor', 'Poor', 'Okay', 'Good', 'Excellent'],
    comment: 'Tell us more (optional)', commentPh: 'What went well? What could we do better?',
    publish: 'You may share my comment on the website (we show only the name below)', name: 'Name to show', namePh: 'e.g. Marie N.',
    send: 'Send my feedback', sending: 'Sending…', thanks: 'Thank you for your feedback!',
    thanksText: 'Your opinion helps us care better for every patient. May God bless you.', update: 'You already rated this visit. You can update your feedback below.',
    invalid: 'This feedback link is not valid or has expired.', back: 'Back to the website', error: 'Could not send. Please try again.',
  },
  fr: {
    kicker: 'Votre avis', title: 'Comment s’est passée votre visite ?', hello: (n: string) => `Merci, ${n}, pour votre confiance en Hope Clinic Koumé.`,
    question: 'Quelle note donnez-vous à votre visite ?', labels: ['Très mauvais', 'Mauvais', 'Correct', 'Bien', 'Excellent'],
    comment: 'Dites-nous en plus (facultatif)', commentPh: 'Qu’est-ce qui s’est bien passé ? Que pouvons-nous améliorer ?',
    publish: 'Vous pouvez publier mon commentaire sur le site (seul le nom ci-dessous est affiché)', name: 'Nom à afficher', namePh: 'ex. Marie N.',
    send: 'Envoyer mon avis', sending: 'Envoi…', thanks: 'Merci pour votre avis !',
    thanksText: 'Votre avis nous aide à mieux soigner chaque patient. Que Dieu vous bénisse.', update: 'Vous avez déjà noté cette visite. Vous pouvez modifier votre avis ci-dessous.',
    invalid: 'Ce lien d’avis n’est pas valide ou a expiré.', back: 'Retour au site', error: 'Envoi impossible. Veuillez réessayer.',
  },
};

export default function FeedbackPage() {
  const params = useParams<{ locale?: string }>();
  const lang = params?.locale === 'fr' ? 'fr' : 'en';
  const t = TXT[lang];

  const [ref, setRef] = useState('');
  const [token, setToken] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'invalid' | 'done'>('loading');
  const [firstName, setFirstName] = useState('');
  const [already, setAlready] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [publish, setPublish] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get('ref') ?? '', tk = q.get('t') ?? '';
    const pre = Number(q.get('rating'));
    setRef(r); setToken(tk);
    if (pre >= 1 && pre <= 5) setRating(pre);
    if (!r || !tk) { setState('invalid'); return; }
    fetch(`/api/feedback?ref=${encodeURIComponent(r)}&t=${encodeURIComponent(tk)}`, { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(d => {
        setFirstName(d.first_name); setAlready(Boolean(d.submitted));
        if (d.submitted && d.rating && !(pre >= 1)) setRating(d.rating);
        setDisplayName(d.first_name);
        setState('ready');
      })
      .catch(() => setState('invalid'));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    setSending(true); setError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref, t: token, rating, comment, publish, display_name: displayName, website }),
      });
      if (res.ok) setState('done');
      else setError((await res.json().catch(() => ({}))).error || t.error);
    } catch { setError(t.error); } finally { setSending(false); }
  };

  const shown = hover || rating;

  return (
    <div className="bg-surface-soft min-h-screen" translate={lang === 'fr' ? 'no' : undefined}>
      <div className={`relative py-14 bg-cover bg-center ${lang === 'fr' ? 'notranslate' : ''}`} style={{ backgroundImage: "url('/images/site/page-booking.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative text-center text-white px-4">
          <span className="brand-kicker">{t.kicker}</span>
          <h1 className="text-3xl sm:text-4xl font-bold mt-1" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.title}</h1>
        </div>
      </div>

      <div className={`max-w-xl mx-auto px-4 py-10 ${lang === 'fr' ? 'notranslate' : ''}`}>
        {state === 'loading' && <div className="h-64 bg-white rounded-2xl animate-pulse" />}

        {state === 'invalid' && (
          <div className="bg-white rounded-2xl shadow-md border border-brand-blue-100 p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <p className="text-brand-body">{t.invalid}</p>
            <Link href={lang === 'fr' ? '/fr' : '/'} className="inline-block mt-5 bg-brand-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">{t.back}</Link>
          </div>
        )}

        {state === 'done' && (
          <div className="bg-white rounded-2xl shadow-md border border-brand-blue-100 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4"><CheckCircle className="w-8 h-8 text-green-600" /></div>
            <h2 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.thanks}</h2>
            <p className="text-brand-body mt-2 text-sm flex items-center justify-center gap-1.5"><Heart className="w-4 h-4 text-brand-rose-500" /> {t.thanksText}</p>
            <Link href={lang === 'fr' ? '/fr' : '/'} className="inline-block mt-6 bg-brand-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">{t.back}</Link>
          </div>
        )}

        {state === 'ready' && (
          <form onSubmit={submit} className="bg-white rounded-2xl shadow-md border border-brand-blue-100 p-6 sm:p-8 space-y-5">
            <p className="text-brand-body">{t.hello(firstName)}</p>
            {already && <p className="text-sm bg-brand-blue-50 text-brand-blue-700 rounded-lg px-3 py-2">{t.update}</p>}
            <div>
              <p className="text-sm font-semibold text-brand-ink mb-2">{t.question}</p>
              <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={t.question}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5 – ${t.labels[n - 1]}`}
                    onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} className="p-1">
                    <Star className={`w-9 h-9 transition-colors ${n <= shown ? 'fill-brand-yellow-500 text-brand-yellow-400' : 'text-brand-blue-100'}`} />
                  </button>
                ))}
                {shown > 0 && <span className="ml-2 text-sm font-semibold text-brand-ink">{t.labels[shown - 1]}</span>}
              </div>
            </div>
            <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
              <input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
            </div>
            <div>
              <label htmlFor="fb-comment" className="block text-sm font-medium text-brand-body mb-1.5">{t.comment}</label>
              <textarea id="fb-comment" rows={4} maxLength={1500} value={comment} onChange={e => setComment(e.target.value)} placeholder={t.commentPh}
                className="w-full border border-brand-blue-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 resize-none" />
            </div>
            {rating >= 4 && comment.trim().length >= 10 && (
              <div className="space-y-3 bg-surface-soft rounded-xl p-4">
                <label className="flex items-start gap-2 text-sm text-brand-body">
                  <input type="checkbox" checked={publish} onChange={e => setPublish(e.target.checked)} className="mt-1" /> {t.publish}
                </label>
                {publish && (
                  <div>
                    <label htmlFor="fb-name" className="block text-xs font-medium text-brand-body mb-1">{t.name}</label>
                    <input id="fb-name" maxLength={80} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder={t.namePh}
                      className="w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm bg-white" />
                  </div>
                )}
              </div>
            )}
            {error && <p role="alert" className="text-sm text-brand-red-500">{error}</p>}
            <button type="submit" disabled={!rating || sending}
              className="w-full flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-brand-blue-700 disabled:opacity-50">
              {sending && <Loader2 className="w-4 h-4 animate-spin" />} {sending ? t.sending : t.send}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
