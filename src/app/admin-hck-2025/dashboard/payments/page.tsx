'use client';
import { useEffect, useState } from 'react';
import { Wallet, Smartphone } from 'lucide-react';
import { DEFAULT_PAYMENTS, PAYMENTS_LIVE, type PaymentsConfig } from '@/lib/site-settings';
import { Card, Field, SaveButton, StatusMessage, Toggle, inputCls, useSetting } from '@/components/admin/ui';

interface PayRow {
  id: string; reference_number: string; patient_name: string; appointment_date: string;
  payment_status: string | null; payment_amount: number | null; payment_method: string | null; payment_reference: string | null;
}

const xaf = (n: number) => `${n.toLocaleString('fr-FR')} XAF`;

/** Mobile money numbers shown to patients after booking, and payments patients have reported. */
export default function PaymentsManager() {
  const { value: p, setValue, loading, saving, status, save } = useSetting<PaymentsConfig>('payments', DEFAULT_PAYMENTS);
  const set = <K extends keyof PaymentsConfig>(k: K, v: PaymentsConfig[K]) => setValue(prev => ({ ...prev, [k]: v }));

  const [rows, setRows] = useState<PayRow[]>([]);
  useEffect(() => {
    fetch('/api/admin/appointments?payment=reported', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : []))
      .then((d: PayRow[]) => setRows(Array.isArray(d) ? d : []))
      .catch(() => setRows([]));
  }, []);

  const markPaid = async (r: PayRow) => {
    const amount = window.prompt(`Amount received for ${r.reference_number} (XAF)`, String(r.payment_amount ?? p.consultation_fee ?? ''));
    if (amount === null) return;
    const res = await fetch(`/api/admin/appointments/${r.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_status: 'PAID', payment_amount: Number(amount) || 0 }),
    });
    if (res.ok) setRows(prev => prev.filter(x => x.id !== r.id));
    else window.alert('Could not update the payment.');
  };

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <Wallet className="w-6 h-6" /> Mobile Money Payments
          </h1>
          <p className="text-sm text-brand-muted">
            Patients see these numbers after booking and on the appointment tracker. They pay from their own phone and send you the transaction ID;
            the website never takes money itself. Check each payment in your MTN or Orange account before marking it paid.
          </p>
        </div>
        <SaveButton saving={saving} onClick={() => save()} />
      </div>
      <StatusMessage status={status} />
      {!PAYMENTS_LIVE && (
        <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm">
          <strong>Payments are dormant.</strong> Patients are not asked to pay and the payment form is closed, whatever is saved here.
          You can prepare the numbers now; a developer switches the feature on (PAYMENTS_LIVE in src/lib/site-settings.ts) when the clinic is ready.
        </p>
      )}

      <Card title="Show payment options">
        <Toggle checked={p.enabled} onChange={v => set('enabled', v)} label="Show “Pay by Mobile Money” to patients" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Consultation fee (XAF)" hint="0 = don't show an amount">
            <input type="number" min={0} step={500} className={inputCls} value={p.consultation_fee} onChange={e => set('consultation_fee', Math.max(0, Number(e.target.value) || 0))} />
          </Field>
          <Field label="Campaign booking fee (XAF)" hint="0 = free during the campaign (no payment box shown)">
            <input type="number" min={0} step={500} className={inputCls} value={p.campaign_fee} onChange={e => set('campaign_fee', Math.max(0, Number(e.target.value) || 0))} />
          </Field>
        </div>
      </Card>

      <Card title="MTN Mobile Money" description="Leave the number empty to hide MTN.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="MTN MoMo number or merchant code"><input className={inputCls} value={p.mtn_number} placeholder="6XX XXX XXX" onChange={e => set('mtn_number', e.target.value)} /></Field>
          <Field label="Account name patients will see"><input className={inputCls} value={p.mtn_name} onChange={e => set('mtn_name', e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Orange Money" description="Leave the number empty to hide Orange Money.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Orange Money number or merchant code"><input className={inputCls} value={p.orange_number} placeholder="6XX XXX XXX" onChange={e => set('orange_number', e.target.value)} /></Field>
          <Field label="Account name patients will see"><input className={inputCls} value={p.orange_name} onChange={e => set('orange_name', e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Note to patients">
        <Field label="English"><textarea rows={2} className={inputCls} value={p.note_en} onChange={e => set('note_en', e.target.value)} /></Field>
        <Field label="French"><textarea rows={2} className={inputCls} value={p.note_fr} onChange={e => set('note_fr', e.target.value)} /></Field>
      </Card>

      <Card title="Payments reported by patients" description="Patients who said they paid. Confirm the transaction in your Mobile Money account, then mark it paid.">
        {rows.length === 0 ? (
          <p className="text-sm text-brand-muted">No payments waiting for confirmation.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-brand-muted border-b border-brand-blue-100">
                <th className="py-2 pr-3">Reference</th><th className="py-2 pr-3">Patient</th><th className="py-2 pr-3">Visit</th>
                <th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Transaction ID</th><th className="py-2 pr-3 text-right">Amount</th><th />
              </tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b border-brand-blue-100">
                    <td className="py-2 pr-3 font-mono">{r.reference_number}</td>
                    <td className="py-2 pr-3">{r.patient_name}</td>
                    <td className="py-2 pr-3">{r.appointment_date}</td>
                    <td className="py-2 pr-3 flex items-center gap-1"><Smartphone className="w-3.5 h-3.5" />{r.payment_method ?? '—'}</td>
                    <td className="py-2 pr-3 font-mono">{r.payment_reference ?? '—'}</td>
                    <td className="py-2 pr-3 text-right">{r.payment_amount ? xaf(r.payment_amount) : '—'}</td>
                    <td className="py-2 text-right">
                      <button type="button" onClick={() => markPaid(r)} className="bg-green-700 text-white px-3 py-1 rounded-lg text-xs font-semibold hover:bg-green-800">Mark paid</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
