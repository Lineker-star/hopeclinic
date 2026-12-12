'use client';
import { useState } from 'react';
import { Smartphone, Copy, Loader2, CheckCircle } from 'lucide-react';
import { usePayments } from '@/hooks/useSiteSettings';
import { PAYMENTS_LIVE } from '@/lib/site-settings';
import { localizeMessage, type PatientLang } from '@/lib/i18n-booking';

const T = {
  en: {
    title: 'Pay by Mobile Money (optional)',
    fee: 'Consultation fee',
    mtnHow: 'Dial *126# → Transfer money → enter the number below.',
    orangeHow: 'Dial #150# → Transfer → enter the number below.',
    name: 'Name',
    noteRef: (r: string) => `Write your reference ${r} as the payment reason.`,
    reportQ: 'Already paid? Tell us the transaction ID from your confirmation SMS:',
    method: 'Paid with', txPh: 'Transaction ID', amountPh: 'Amount (XAF)', send: 'Send',
    sent: 'Thank you. We will check your payment and confirm it.',
    pending: 'Payment reported — the clinic is checking it.',
    paid: 'Payment received. Thank you.',
    err: 'Could not send. Please try again, or show your SMS at the clinic.',
    copy: 'Copy number',
  },
  fr: {
    title: 'Payer par Mobile Money (facultatif)',
    fee: 'Frais de consultation',
    mtnHow: 'Composez *126# → Transfert d’argent → saisissez le numéro ci-dessous.',
    orangeHow: 'Composez #150# → Transfert → saisissez le numéro ci-dessous.',
    name: 'Nom',
    noteRef: (r: string) => `Indiquez votre référence ${r} comme motif du paiement.`,
    reportQ: 'Déjà payé ? Indiquez l’identifiant de transaction reçu par SMS :',
    method: 'Payé avec', txPh: 'Identifiant de transaction', amountPh: 'Montant (XAF)', send: 'Envoyer',
    sent: 'Merci. Nous allons vérifier votre paiement et le confirmer.',
    pending: 'Paiement signalé — la clinique le vérifie.',
    paid: 'Paiement reçu. Merci.',
    err: 'Envoi impossible. Réessayez, ou montrez votre SMS à la clinique.',
    copy: 'Copier le numéro',
  },
};

interface Props {
  lang: PatientLang;
  reference: string;
  email: string;
  campaign?: boolean;
  paymentStatus?: string | null;
}

/**
 * Mobile money instructions + "I have paid" form. Nothing is charged by the website:
 * patients pay from their phone and the clinic confirms the transaction in Admin → Payments.
 */
export default function MobileMoneyBox({ lang, reference, email, campaign, paymentStatus }: Props) {
  const p = usePayments();
  const t = T[lang];
  const [method, setMethod] = useState<'mtn' | 'orange'>(p.mtn_number ? 'mtn' : 'orange');
  const [tx, setTx] = useState('');
  const [amount, setAmount] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  const fee = campaign ? p.campaign_fee : p.consultation_fee;
  const hasNumber = Boolean(p.mtn_number || p.orange_number);
  if (!PAYMENTS_LIVE || !p.enabled || !hasNumber || (campaign && !p.campaign_fee)) return null;
  if (paymentStatus === 'PAID' || paymentStatus === 'WAIVED') {
    return <p className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl p-3"><CheckCircle className="w-4 h-4" />{t.paid}</p>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending'); setError('');
    try {
      const res = await fetch('/api/appointments/payment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, email, method, transaction_id: tx, amount: amount || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setState('sent');
      else { setState('error'); setError(localizeMessage(lang, data.error || t.err)); }
    } catch { setState('error'); setError(t.err); }
  };

  const num = (label: string, how: string, number: string, name: string) => (
    <div className="bg-white rounded-lg border border-brand-blue-100 p-3">
      <p className="font-semibold text-brand-ink">{label}</p>
      <p className="text-xs text-brand-body mt-0.5">{how}</p>
      <div className="flex items-center gap-2 mt-1.5">
        <span className="text-lg font-black tabular-nums tracking-wide text-brand-ink">{number}</span>
        <button type="button" onClick={() => navigator.clipboard?.writeText(number.replace(/\s/g, ''))} className="p-1 rounded hover:bg-brand-blue-50" aria-label={t.copy}>
          <Copy className="w-3.5 h-3.5 text-brand-muted" />
        </button>
      </div>
      {name && <p className="text-xs text-brand-muted">{t.name} : {name}</p>}
    </div>
  );

  return (
    <div className="bg-brand-yellow-50 border border-brand-yellow-300 rounded-xl p-4 text-left text-sm space-y-3">
      <p className="font-bold text-brand-ink flex items-center gap-2"><Smartphone className="w-4 h-4" />{t.title}</p>
      {fee > 0 && <p>{t.fee} : <strong>{fee.toLocaleString('fr-FR')} XAF</strong></p>}
      <div className="grid gap-2">
        {p.mtn_number && num("MTN Mobile Money", t.mtnHow, p.mtn_number, p.mtn_name)}
        {p.orange_number && num("Orange Money", t.orangeHow, p.orange_number, p.orange_name)}
      </div>
      <p className="text-xs text-brand-body">{t.noteRef(reference)} {lang === 'fr' ? p.note_fr : p.note_en}</p>

      {paymentStatus === 'PENDING' || state === 'sent' ? (
        <p className="flex items-center gap-2 text-green-700"><CheckCircle className="w-4 h-4" />{state === 'sent' ? t.sent : t.pending}</p>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <p className="text-xs font-semibold text-brand-ink">{t.reportQ}</p>
          <div className="flex flex-wrap gap-2">
            <select aria-label={t.method} value={method} onChange={e => setMethod(e.target.value as 'mtn' | 'orange')}
              className="border border-brand-blue-100 rounded-lg px-2 py-2 text-sm bg-white">
              {p.mtn_number && <option value="mtn">MTN MoMo</option>}
              {p.orange_number && <option value="orange">Orange Money</option>}
            </select>
            <input required minLength={4} maxLength={60} value={tx} onChange={e => setTx(e.target.value)} placeholder={t.txPh}
              className="flex-1 min-w-[140px] border border-brand-blue-100 rounded-lg px-3 py-2 text-sm" />
            <input type="number" min={0} value={amount} onChange={e => setAmount(e.target.value)} placeholder={t.amountPh}
              className="w-32 border border-brand-blue-100 rounded-lg px-3 py-2 text-sm" />
            <button type="submit" disabled={state === 'sending'}
              className="inline-flex items-center gap-1.5 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60">
              {state === 'sending' && <Loader2 className="w-4 h-4 animate-spin" />}{t.send}
            </button>
          </div>
          {state === 'error' && <p className="text-xs text-brand-red-500">{error}</p>}
        </form>
      )}
    </div>
  );
}
