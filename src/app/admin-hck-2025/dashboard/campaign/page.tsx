'use client';
import { Eye, Megaphone, RotateCcw, RefreshCw } from 'lucide-react';
import { DEFAULT_CAMPAIGN, campaignStatus, type CampaignConfig } from '@/lib/site-settings';
import { Card, Field, ImageUpload, SaveButton, StatusMessage, StringList, Toggle, inputCls, useSetting } from '@/components/admin/ui';
import { formatDate } from '@/lib/utils';

const FREQUENCIES: { value: CampaignConfig['frequency']; label: string; hint: string }[] = [
  { value: 'session', label: 'Once per visit', hint: 'Shown again when the visitor comes back another day/tab session (recommended)' },
  { value: 'daily', label: 'Once per day', hint: 'At most once every 24 hours per visitor' },
  { value: 'once', label: 'Only once', hint: 'Never again after the visitor closes it' },
  { value: 'always', label: 'Every page load', hint: 'Shown on every visit — use sparingly' },
];

export default function CampaignManager() {
  const { value: c, setValue, loading, saving, status, save, reset } = useSetting<CampaignConfig>('campaign_popup', DEFAULT_CAMPAIGN);
  const set = <K extends keyof CampaignConfig>(k: K, v: CampaignConfig[K]) => setValue(prev => ({ ...prev, [k]: v }));
  const st = campaignStatus(c);
  const datesInvalid = c.end_date < c.start_date;

  const onSave = () => { if (!datesInvalid) save(); };

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <Megaphone className="w-6 h-6 text-brand-blue-700" /> Campaign Pop-up
          </h1>
          <p className="text-sm text-brand-muted">The animated announcement every visitor sees, plus the homepage spotlight and the booking option.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/?campaign_preview=1" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-brand-blue-100 bg-white px-4 py-2.5 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
            <Eye className="w-4 h-4" /> Preview (save first)
          </a>
          <SaveButton saving={saving} onClick={onSave} />
        </div>
      </div>

      <div className={`rounded-xl px-4 py-3 text-sm font-medium border ${
        st.phase === 'ongoing' ? 'bg-green-50 border-green-200 text-green-800'
          : st.phase === 'upcoming' ? 'bg-blue-50 border-blue-200 text-blue-800'
            : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
        {st.phase === 'ongoing' && `● Live — visible to visitors now (${st.daysLeft} day${st.daysLeft === 1 ? '' : 's'} left, ends ${formatDate(c.end_date)}).`}
        {st.phase === 'upcoming' && `● Promoting — starts in ${st.daysToStart} day${st.daysToStart === 1 ? '' : 's'} (${formatDate(c.start_date)}). Visitors see a countdown.`}
        {st.phase === 'ended' && '● Ended — the pop-up hides itself automatically after the end date.'}
        {st.phase === 'disabled' && '● Turned off — no visitor sees the pop-up.'}
      </div>
      <StatusMessage status={status} />

      <Card title="Display" description="When and how often visitors see the pop-up.">
        <Toggle checked={c.enabled} onChange={v => set('enabled', v)} label="Show the campaign pop-up on the website" />
        <Toggle checked={c.show_floating_badge} onChange={v => set('show_floating_badge', v)} label="Show the floating campaign button after the pop-up is closed" />
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Start date *"><input type="date" className={inputCls} value={c.start_date} onChange={e => set('start_date', e.target.value)} /></Field>
          <Field label="End date *"><input type="date" className={inputCls} value={c.end_date} onChange={e => set('end_date', e.target.value)} /></Field>
          <Field label="Delay before showing (seconds)">
            <input type="number" min={0} max={60} className={inputCls} value={c.show_after_seconds} onChange={e => set('show_after_seconds', Math.max(0, Math.min(60, Number(e.target.value) || 0)))} />
          </Field>
        </div>
        {datesInvalid && <p className="text-sm text-brand-red-500">The end date must be on or after the start date.</p>}
        <div>
          <p className="text-xs font-semibold text-brand-ink mb-2">Frequency</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {FREQUENCIES.map(f => (
              <label key={f.value} className={`flex gap-3 p-3 rounded-lg border cursor-pointer ${c.frequency === f.value ? 'border-brand-blue-600 bg-brand-blue-600/5' : 'border-brand-blue-100'}`}>
                <input type="radio" name="freq" checked={c.frequency === f.value} onChange={() => set('frequency', f.value)} className="mt-1" />
                <span><span className="block text-sm font-semibold text-brand-ink">{f.label}</span><span className="block text-xs text-brand-muted">{f.hint}</span></span>
              </label>
            ))}
          </div>
        </div>
        <Field label="Campaign ID" hint="Change it (e.g. add -v2) to show the pop-up again to visitors who already closed it.">
          <div className="flex gap-2">
            <input className={inputCls} value={c.campaign_id} onChange={e => set('campaign_id', e.target.value.replace(/[^a-z0-9-]/gi, '-').toLowerCase())} />
            <button type="button" onClick={() => set('campaign_id', `${c.campaign_id.replace(/-v\d+$/, '')}-v${Date.now().toString(36).slice(-4)}`)}
              className="inline-flex items-center gap-1 px-3 rounded-lg border border-brand-blue-100 text-sm text-brand-ink whitespace-nowrap hover:border-brand-blue-600">
              <RefreshCw className="w-4 h-4" /> Show again to all
            </button>
          </div>
        </Field>
      </Card>

      <Card title="Content" description="Texts shown in the pop-up and the homepage spotlight.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Title"><input className={inputCls} value={c.title} onChange={e => set('title', e.target.value)} /></Field>
          <Field label="Title accent (gold)"><input className={inputCls} value={c.title_accent} onChange={e => set('title_accent', e.target.value)} /></Field>
          <Field label="Subtitle"><input className={inputCls} value={c.subtitle} onChange={e => set('subtitle', e.target.value)} /></Field>
          <Field label="Badge text"><input className={inputCls} value={c.badge_text} onChange={e => set('badge_text', e.target.value)} /></Field>
          <Field label="Theme"><input className={inputCls} value={c.theme} onChange={e => set('theme', e.target.value)} /></Field>
          <Field label="Theme translation"><input className={inputCls} value={c.theme_translation} onChange={e => set('theme_translation', e.target.value)} /></Field>
          <Field label="Highlight"><input className={inputCls} value={c.highlight} onChange={e => set('highlight', e.target.value)} /></Field>
          <Field label="Highlight accent"><input className={inputCls} value={c.highlight_accent} onChange={e => set('highlight_accent', e.target.value)} /></Field>
        </div>
        <Field label={`Specialties offered (${c.services.length})`}>
          <StringList items={c.services} onChange={v => set('services', v)} placeholder="e.g. Cardiologie" />
        </Field>
      </Card>

      <Card title="Flyer" description="Portrait image (A4 ratio works best). JPEG/PNG/WebP up to 10 MB.">
        <ImageUpload value={c.flyer_url} onChange={v => set('flyer_url', v)} folder="campaign" label="Flyer image" />
      </Card>

      <Card title="Location, contacts & call to action">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Location"><input className={inputCls} value={c.location} onChange={e => set('location', e.target.value)} /></Field>
          <Field label="Email"><input type="email" className={inputCls} value={c.email} onChange={e => set('email', e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Location details"><input className={inputCls} value={c.location_detail} onChange={e => set('location_detail', e.target.value)} /></Field>
          </div>
          <Field label="Button label"><input className={inputCls} value={c.cta_label} onChange={e => set('cta_label', e.target.value)} /></Field>
          <Field label="Button link" hint="Default opens the booking form with the campaign pre-selected.">
            <input className={inputCls} value={c.cta_url} onChange={e => set('cta_url', e.target.value)} />
          </Field>
        </div>
        <Field label="Phone numbers (first one is used for the Call & WhatsApp buttons)">
          <StringList items={c.phones} onChange={v => set('phones', v)} placeholder="+237 ..." />
        </Field>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
        <button type="button" onClick={() => { if (confirm('Reset all fields to the December 2026 campaign defaults? (not saved until you click Save)')) reset(); }}
          className="inline-flex items-center gap-2 text-sm text-brand-muted hover:text-brand-red-500">
          <RotateCcw className="w-4 h-4" /> Reset to defaults
        </button>
        <div className="flex items-center gap-3">
          <StatusMessage status={status} />
          <SaveButton saving={saving} onClick={onSave} />
        </div>
      </div>
    </div>
  );
}
