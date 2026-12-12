'use client';
import { useCallback, useEffect, useState } from 'react';
import { BellRing, Send, Smartphone, Users, CalendarCheck, Languages, Loader2, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { Card, Field, inputCls, useSetting, SaveButton, StatusMessage } from '@/components/admin/ui';
import { DEFAULT_ANDROID_APP, ANDROID_PACKAGE, ANDROID_UPLOAD_SHA256, normalizeFingerprint, type AndroidAppConfig } from '@/lib/site-settings';
import { enableStaffAlerts, disableStaffAlerts, currentSubscription, pushSupported } from '@/lib/push-client';

interface Stats {
  total: number; news: number; following: number; staff: number; french: number;
  history: { id: string; title: string; body: string; url: string | null; sent: number; failed: number; sent_by: string | null; created_at: string }[];
}

/** Push notifications: staff alerts on this device, and announcements to app users. */
export default function NotificationsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [staffOn, setStaffOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({ title_en: '', body_en: '', title_fr: '', body_fr: '', url: '' });
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/push', { cache: 'no-store' });
    if (r.ok) setStats(await r.json());
  }, []);

  useEffect(() => {
    load();
    (async () => {
      if (!pushSupported()) { setStaffOn(false); return; }
      const sub = await currentSubscription();
      setStaffOn(Boolean(sub) && localStorage.getItem('hc_staff_alerts') === sub?.endpoint);
    })();
  }, [load]);

  const toggleStaff = async () => {
    setBusy(true); setMsg(null);
    try {
      if (staffOn) {
        await disableStaffAlerts();
        localStorage.removeItem('hc_staff_alerts');
        setStaffOn(false);
      } else {
        const state = await enableStaffAlerts();
        if (state !== 'on') {
          setMsg({ ok: false, text: state === 'denied' ? 'Notifications are blocked for this site. Allow them in the browser settings, then try again.' : state === 'ios-needs-install' ? 'On iPhone, add the site to the Home Screen first (Share → Add to Home Screen) and open it from there.' : 'This browser cannot receive notifications.' });
        } else {
          const sub = await currentSubscription();
          if (sub) localStorage.setItem('hc_staff_alerts', sub.endpoint);
          setStaffOn(true);
          await fetch('/api/admin/push/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ test: true }) });
          setMsg({ ok: true, text: 'Staff alerts are on. A test notification was sent to this device.' });
        }
      }
      load();
    } catch {
      setMsg({ ok: false, text: 'Could not change staff alerts. Please try again.' });
    } finally { setBusy(false); }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stats?.news) { setMsg({ ok: false, text: 'Nobody has subscribed to clinic news yet.' }); return; }
    if (!window.confirm(`Send this announcement to ${stats.news} device(s)?`)) return;
    setSending(true); setMsg(null);
    try {
      const r = await fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const d = await r.json();
      if (r.ok) { setMsg({ ok: true, text: `Sent to ${d.sent} device(s)${d.failed ? `, ${d.failed} unreachable (removed if expired)` : ''}.` }); setForm({ title_en: '', body_en: '', title_fr: '', body_fr: '', url: '' }); load(); }
      else setMsg({ ok: false, text: d.error ?? 'Sending failed' });
    } catch { setMsg({ ok: false, text: 'Network error' }); } finally { setSending(false); }
  };

  const tiles = stats ? [
    { label: 'Devices with notifications', value: stats.total, icon: Smartphone },
    { label: 'Subscribed to clinic news', value: stats.news, icon: Users },
    { label: 'Following an appointment', value: stats.following, icon: CalendarCheck },
    { label: 'French-speaking devices', value: stats.french, icon: Languages },
  ] : [];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          <BellRing className="w-6 h-6" /> App &amp; Notifications
        </h1>
        <p className="text-sm text-brand-muted">Patients who install the app or turn on notifications get booking confirmations, changes and day-before reminders automatically. Use this page for staff alerts and announcements.</p>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 text-sm rounded-xl px-4 py-3 ${msg.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {msg.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />} {msg.text}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats ? tiles.map(t => (
          <div key={t.label} className="bg-white rounded-xl border border-brand-blue-100 p-4">
            <t.icon className="w-5 h-5 text-brand-muted" />
            <p className="text-2xl font-bold text-brand-ink mt-2 tabular-nums">{t.value}</p>
            <p className="text-xs text-brand-muted">{t.label}</p>
          </div>
        )) : Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-white rounded-xl border border-brand-blue-100 animate-pulse" />)}
      </div>

      <Card title="Staff alerts on this device" description="Get a notification on this phone or computer for every new booking and every cancellation by a patient. Turn it on on each device the reception uses.">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={toggleStaff} disabled={busy || staffOn === null}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60 ${staffOn ? 'bg-white border border-brand-blue-100 text-brand-ink' : 'bg-brand-blue-600 text-white'}`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
            {staffOn ? 'Turn off on this device' : 'Turn on staff alerts'}
          </button>
          {staffOn && <span className="text-sm text-emerald-700 font-semibold flex items-center gap-1"><CheckCircle className="w-4 h-4" /> On for this device</span>}
          <span className="text-xs text-brand-muted">{stats ? `${stats.staff} staff device(s) in total` : ''}</span>
        </div>
      </Card>

      <Card title="Send an announcement" description="Goes to every device subscribed to clinic news (for example a health campaign, a closure or a new service). French-speaking devices get the French text; if you leave it empty they get the English text.">
        <form onSubmit={send} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <p className="text-xs font-bold text-brand-muted uppercase">English</p>
              <Field label="Title (max 80)"><input required maxLength={80} className={inputCls} value={form.title_en} onChange={e => setForm({ ...form, title_en: e.target.value })} placeholder="Free health campaign 1–10 December" /></Field>
              <Field label="Message (max 240)"><textarea required maxLength={240} rows={3} className={inputCls} value={form.body_en} onChange={e => setForm({ ...form, body_en: e.target.value })} /></Field>
            </div>
            <div className="space-y-3">
              <p className="text-xs font-bold text-brand-muted uppercase">Français</p>
              <Field label="Titre (max 80)"><input maxLength={80} className={inputCls} value={form.title_fr} onChange={e => setForm({ ...form, title_fr: e.target.value })} placeholder="Campagne de santé gratuite du 1er au 10 décembre" /></Field>
              <Field label="Message (max 240)"><textarea maxLength={240} rows={3} className={inputCls} value={form.body_fr} onChange={e => setForm({ ...form, body_fr: e.target.value })} /></Field>
            </div>
          </div>
          <Field label="Page to open when tapped (optional)" hint="A page of this site such as /booking or /blog, or a full https:// link">
            <input className={inputCls} value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="/booking" />
          </Field>
          {/* Preview */}
          {form.title_en && (
            <div className="max-w-sm flex gap-3 bg-surface-soft border border-brand-blue-100 rounded-2xl p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="" className="w-10 h-10 rounded-lg bg-white" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-brand-ink truncate">{form.title_en}</p>
                <p className="text-xs text-brand-body line-clamp-3">{form.body_en}</p>
              </div>
            </div>
          )}
          <button type="submit" disabled={sending} className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send to {stats?.news ?? 0} device(s)
          </button>
        </form>
      </Card>

      <Card title="Sent announcements">
        {!stats?.history.length ? <p className="text-sm text-brand-muted">Nothing sent yet.</p> : (
          <ul className="divide-y divide-brand-blue-100">
            {stats.history.map(h => (
              <li key={h.id} className="py-3 text-sm">
                <p className="font-semibold text-brand-ink">{h.title}</p>
                <p className="text-brand-body">{h.body}</p>
                <p className="text-xs text-brand-muted mt-0.5">{new Date(h.created_at).toLocaleString('en-GB')} · {h.sent} delivered{h.failed ? ` · ${h.failed} failed` : ''}{h.sent_by ? ` · by ${h.sent_by}` : ''}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Share the app with patients">
        <p className="text-sm text-brand-body">Patients install the app from <a href="/app" target="_blank" className="font-semibold text-brand-ink underline">hopeclinic.koume.org/app</a> (French: /fr/app). Put this link on posters, WhatsApp statuses and the campaign flyer.</p>
        <a href="/app" target="_blank" className="inline-flex items-center gap-2 bg-brand-blue-50 text-brand-ink px-4 py-2 rounded-lg text-sm font-semibold"><Download className="w-4 h-4" /> Open the download page</a>
      </Card>

      <PlayStoreCard />
    </div>
  );
}

/** Google Play app: listing link (shows the Play badge on the site) and the Play signing fingerprint. */
function PlayStoreCard() {
  const { value, setValue, loading, saving, status, save } = useSetting<AndroidAppConfig>('android_app', DEFAULT_ANDROID_APP);
  const [fp, setFp] = useState('');
  const [err, setErr] = useState('');
  const list = Array.isArray(value.sha256) ? value.sha256 : [];
  const add = () => {
    const n = normalizeFingerprint(fp);
    if (!n) { setErr('That is not a SHA-256 fingerprint (64 hexadecimal characters, usually written AA:BB:…).'); return; }
    setErr(''); setFp('');
    if (!list.includes(n)) setValue({ ...value, sha256: [...list, n] });
  };
  const validUrl = !value.play_url || value.play_url.startsWith('https://play.google.com/');
  return (
    <Card title="Google Play app (Android)" description={`Package name: ${ANDROID_PACKAGE}. The Play app opens this website full screen, so every change made here appears in it at once.`}>
      {loading ? <Loader2 className="w-5 h-5 animate-spin text-brand-muted" /> : (
        <>
          <Field label="Google Play listing link" hint="Paste it once the app is published. The site then shows a “Get it on Google Play” badge to Android visitors.">
            <input className={inputCls} placeholder={`https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`} value={value.play_url}
              onChange={e => setValue({ ...value, play_url: e.target.value.trim() })} />
          </Field>
          {!validUrl && <p className="text-sm text-brand-red-500">The link should start with https://play.google.com/</p>}
          <Field label="Direct Android download (.apk) — optional" hint="Leave empty: the “Download for Android” buttons use the latest signed build, published automatically by GitHub Actions. Paste another https:// link only to override it.">
            <input className={inputCls} placeholder="https://github.com/Lineker-star/hopeclinic/releases/download/android-latest/hope-clinic-koume.apk" value={value.apk_url ?? ''}
              onChange={e => setValue({ ...value, apk_url: e.target.value.trim() })} />
          </Field>

          <div>
            <p className="text-xs font-semibold text-brand-ink mb-1">App signing key fingerprints</p>
            <p className="text-xs text-brand-body mb-2">In Play Console → <b>Test and release → App integrity → App signing</b>, copy the <b>SHA-256 certificate fingerprint</b> of the <b>App signing key</b> and add it here. Without it, the app installed from Google Play shows a browser address bar.</p>
            <ul className="space-y-1.5 mb-2">
              <li className="text-[11px] font-mono bg-surface-soft rounded px-2 py-1.5 break-all text-brand-body">{ANDROID_UPLOAD_SHA256} <span className="font-sans text-brand-muted">(upload key, built in)</span></li>
              {list.map(x => (
                <li key={x} className="flex items-center gap-2 text-[11px] font-mono bg-surface-soft rounded px-2 py-1.5 break-all">
                  <span className="flex-1">{x}</span>
                  <button type="button" className="font-sans text-xs text-brand-red-500 font-semibold" onClick={() => setValue({ ...value, sha256: list.filter(y => y !== x) })}>Remove</button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input className={inputCls} placeholder="AA:BB:CC:…" value={fp} onChange={e => setFp(e.target.value)} />
              <button type="button" onClick={add} className="shrink-0 bg-brand-blue-50 text-brand-ink px-4 rounded-lg text-sm font-semibold">Add</button>
            </div>
            {err && <p className="mt-1 text-sm text-brand-red-500">{err}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SaveButton saving={saving} onClick={() => { if (validUrl) save(); }} />
            <a href="/.well-known/assetlinks.json" target="_blank" className="text-sm font-semibold text-brand-ink underline">Check the verification file</a>
          </div>
          <StatusMessage status={status} />
        </>
      )}
    </Card>
  );
}
