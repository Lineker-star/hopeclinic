'use client';
import { Plus, Trash2, Settings as SettingsIcon } from 'lucide-react';
import { DEFAULT_SITE_INFO, type SiteInfo } from '@/lib/site-settings';
import { Card, Field, SaveButton, StatusMessage, inputCls, useSetting } from '@/components/admin/ui';

/** Contact details, opening hours and social links used across the whole website. */
export default function SettingsManager() {
  const { value: s, setValue, loading, saving, status, save } = useSetting<SiteInfo>('site_info', DEFAULT_SITE_INFO);
  const set = <K extends keyof SiteInfo>(k: K, v: SiteInfo[K]) => setValue(prev => ({ ...prev, [k]: v }));

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <SettingsIcon className="w-6 h-6" /> Site Settings
          </h1>
          <p className="text-sm text-brand-muted">Used by the top bar, footer, contact page, map, booking page and emergency button.</p>
        </div>
        <SaveButton saving={saving} onClick={() => save()} />
      </div>
      <StatusMessage status={status} />

      <Card title="Clinic">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Clinic name"><input className={inputCls} value={s.clinic_name} onChange={e => set('clinic_name', e.target.value)} /></Field>
          <Field label="Tagline"><input className={inputCls} value={s.tagline} onChange={e => set('tagline', e.target.value)} /></Field>
          <Field label="Emergency phone (24/7)"><input className={inputCls} value={s.emergency_phone} onChange={e => set('emergency_phone', e.target.value)} /></Field>
          <Field label="WhatsApp number" hint="International format, digits only — e.g. 237650441422">
            <input className={inputCls} value={s.whatsapp} onChange={e => set('whatsapp', e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field label="Email"><input type="email" className={inputCls} value={s.email} onChange={e => set('email', e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Phone numbers" description="The second number is used for appointment calls on the booking page.">
        {s.phones.map((p, i) => (
          <div key={i} className="flex gap-2">
            <input className={inputCls} value={p.number} placeholder="+237 ..." onChange={e => set('phones', s.phones.map((x, j) => j === i ? { ...x, number: e.target.value } : x))} />
            <input className={inputCls} value={p.label} placeholder="Label" onChange={e => set('phones', s.phones.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
            <button type="button" onClick={() => set('phones', s.phones.filter((_, j) => j !== i))} className="p-2 text-brand-muted hover:text-brand-red-500" aria-label="Remove phone"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => set('phones', [...s.phones, { number: '', label: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><Plus className="w-4 h-4" /> Add phone</button>
      </Card>

      <Card title="Opening hours">
        {s.hours.map((h, i) => (
          <div key={i} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
            <input className={inputCls} value={h.days} placeholder="Monday – Friday" onChange={e => set('hours', s.hours.map((x, j) => j === i ? { ...x, days: e.target.value } : x))} />
            <input className={inputCls} value={h.hours} placeholder="08:00 – 17:00" onChange={e => set('hours', s.hours.map((x, j) => j === i ? { ...x, hours: e.target.value } : x))} />
            <label className="flex items-center gap-1 text-xs text-brand-body whitespace-nowrap">
              <input type="checkbox" checked={!!h.emergency} onChange={e => set('hours', s.hours.map((x, j) => j === i ? { ...x, emergency: e.target.checked } : x))} /> Emergency
            </label>
            <button type="button" onClick={() => set('hours', s.hours.filter((_, j) => j !== i))} className="p-2 text-brand-muted hover:text-brand-red-500" aria-label="Remove row"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => set('hours', [...s.hours, { days: '', hours: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><Plus className="w-4 h-4" /> Add row</button>
      </Card>

      <Card title="Address & map">
        <Field label="Address (one line per row)">
          <textarea rows={4} className={inputCls} value={s.address_lines.join('\n')} onChange={e => set('address_lines', e.target.value.split('\n'))} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Map latitude"><input type="number" step="0.0001" className={inputCls} value={s.map_lat} onChange={e => set('map_lat', Number(e.target.value))} /></Field>
          <Field label="Map longitude"><input type="number" step="0.0001" className={inputCls} value={s.map_lng} onChange={e => set('map_lng', Number(e.target.value))} /></Field>
        </div>
      </Card>

      <Card title="Social media">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Facebook URL"><input className={inputCls} value={s.facebook_url} onChange={e => set('facebook_url', e.target.value)} /></Field>
          <Field label="Instagram URL"><input className={inputCls} value={s.instagram_url} onChange={e => set('instagram_url', e.target.value)} /></Field>
        </div>
      </Card>

      <div className="flex justify-end items-center gap-3 pb-6">
        <StatusMessage status={status} />
        <SaveButton saving={saving} onClick={() => save({ ...s, address_lines: s.address_lines.filter(l => l.trim()), phones: s.phones.filter(p => p.number.trim()) })} />
      </div>
    </div>
  );
}
