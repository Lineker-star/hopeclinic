'use client';
import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Loader2, Download, Play, History, KeyRound, AlertTriangle } from 'lucide-react';
import { useAdmin } from '@/components/admin/AdminContext';
import { Card, inputCls } from '@/components/admin/ui';

interface AuditRow { id: string; created_at: string; admin_email: string | null; action: string; entity: string | null; entity_id: string | null; summary: string | null; ip: string | null }
interface Backup { name: string; size: number | null; url: string | null }

const ACTION_LABEL: Record<string, string> = {
  login: 'Signed in', login_failed: 'Failed sign-in', login_2fa_failed: 'Wrong two-step code', create: 'Created', update: 'Updated', delete: 'Deleted',
  settings: 'Changed settings', '2fa_enabled': 'Turned on two-step', '2fa_disabled': 'Turned off two-step', '2fa_reset': 'Reset two-step',
  run_daily_job: 'Ran daily job', backups_listed: 'Opened backups',
};

export default function SecurityPage() {
  const me = useAdmin();
  const superAdmin = me?.role === 'super_admin';

  /* Two-step sign-in */
  const [tf, setTf] = useState<{ available: boolean; enabled: boolean } | null>(null);
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [tfBusy, setTfBusy] = useState(false);
  const [tfMsg, setTfMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { fetch('/api/admin/auth/2fa').then(r => r.json()).then(setTf).catch(() => {}); }, []);
  const tfAction = async (action: 'setup' | 'enable' | 'disable') => {
    setTfBusy(true); setTfMsg(null);
    try {
      const res = await fetch('/api/admin/auth/2fa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, code }) });
      const d = await res.json();
      if (!res.ok) { setTfMsg({ ok: false, text: d.error || 'Something went wrong' }); return; }
      if (action === 'setup') setSetup(d);
      if (action === 'enable') { setTf({ available: true, enabled: true }); setSetup(null); setTfMsg({ ok: true, text: 'Two-step sign-in is on. You will need a code from your app at every sign-in.' }); }
      if (action === 'disable') { setTf({ available: true, enabled: false }); setTfMsg({ ok: true, text: 'Two-step sign-in is off.' }); }
      setCode('');
    } finally { setTfBusy(false); }
  };

  /* Activity log, backups, daily job (super admins) */
  const [log, setLog] = useState<AuditRow[] | null>(null);
  const [backups, setBackups] = useState<Backup[] | null>(null);
  const [job, setJob] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' });
  const loadLog = useCallback(() => { fetch('/api/admin/audit?limit=200').then(r => (r.ok ? r.json() : [])).then(setLog).catch(() => setLog([])); }, []);
  const loadBackups = useCallback(() => { fetch('/api/admin/backups').then(r => (r.ok ? r.json() : [])).then(setBackups).catch(() => setBackups([])); }, []);
  useEffect(() => { if (superAdmin) { loadLog(); loadBackups(); } }, [superAdmin, loadLog, loadBackups]);
  const runJob = async (only: 'reminders' | 'backup') => {
    setJob({ busy: true, text: '' });
    try {
      const d = await fetch(`/api/cron/daily?only=${only}`, { cache: 'no-store' }).then(r => r.json());
      const text = only === 'reminders'
        ? (d.reminders?.error ? `Error: ${d.reminders.error}` : `Reminders for ${d.reminders?.date}: ${d.reminders?.sent ?? 0} sent, ${d.reminders?.skipped ?? 0} not sent, ${d.reminders?.due ?? 0} due.`)
        : (d.backup?.error ? `Error: ${d.backup.error}` : `Backup saved: ${d.backup?.file} (${Math.round((d.backup?.bytes ?? 0) / 1024)} KB).`);
      setJob({ busy: false, text });
      if (only === 'backup') loadBackups();
      loadLog();
    } catch { setJob({ busy: false, text: 'Could not run the job.' }); }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          <ShieldCheck className="w-6 h-6" /> Security
        </h1>
        <p className="text-sm text-brand-muted">Two-step sign-in, activity log, backups and the daily reminder job.</p>
      </div>

      <Card title="Two-step sign-in" description="After your password, you also enter a 6-digit code from an app on your phone (Google Authenticator, Microsoft Authenticator, Authy…). A stolen password alone is then not enough.">
        {!tf ? <Loader2 className="w-5 h-5 animate-spin text-brand-muted" /> : !tf.available ? (
          <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3 flex gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            You are signed in with the bootstrap account from the Vercel settings, which can’t use two-step sign-in. Create a named super-admin account under <strong className="mx-1">Admin Users</strong>, sign in with it, then turn this on.</p>
        ) : tf.enabled ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-emerald-700">✓ Two-step sign-in is ON for your account.</p>
            <div className="flex flex-wrap gap-2 items-end max-w-md">
              <input className={inputCls} inputMode="numeric" placeholder="Current 6-digit code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              <button type="button" disabled={tfBusy || code.length !== 6} onClick={() => tfAction('disable')} className="px-3 py-2 rounded-lg border border-red-200 text-red-700 text-sm font-semibold disabled:opacity-50">Turn off</button>
            </div>
          </div>
        ) : setup ? (
          <div className="grid sm:grid-cols-[auto_1fr] gap-5 items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR code for your authenticator app" className="w-48 h-48 border border-brand-blue-100 rounded-lg" />
            <ol className="text-sm text-brand-body space-y-2 list-decimal pl-5">
              <li>Open your authenticator app and add an account by scanning this QR code.</li>
              <li>Can’t scan? Enter this key by hand: <code className="bg-brand-blue-50 px-1.5 py-0.5 rounded text-xs break-all">{setup.secret}</code></li>
              <li>Type the 6-digit code the app shows:</li>
              <li className="list-none -ml-5 flex gap-2 max-w-xs">
                <input className={inputCls} inputMode="numeric" placeholder="000000" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                <button type="button" disabled={tfBusy || code.length !== 6} onClick={() => tfAction('enable')} className="px-3 py-2 rounded-lg bg-brand-blue-600 text-white text-sm font-semibold disabled:opacity-50">Turn on</button>
              </li>
            </ol>
          </div>
        ) : (
          <button type="button" onClick={() => tfAction('setup')} disabled={tfBusy} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-blue-600 text-white text-sm font-semibold">
            {tfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Set up two-step sign-in
          </button>
        )}
        {tfMsg && <p className={`text-sm ${tfMsg.ok ? 'text-emerald-700' : 'text-brand-red-500'}`}>{tfMsg.text}</p>}
      </Card>

      {superAdmin && (
        <>
          <Card title="Daily job" description="Runs automatically every evening (about 17:00 Bertoua time): sends reminders for tomorrow’s appointments, then saves a backup. Each patient gets one reminder only.">
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={job.busy} onClick={() => runJob('reminders')} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-blue-50 text-brand-ink text-sm font-semibold"><Play className="w-4 h-4" /> Send tomorrow’s reminders now</button>
              <button type="button" disabled={job.busy} onClick={() => runJob('backup')} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-blue-50 text-brand-ink text-sm font-semibold"><Download className="w-4 h-4" /> Back up now</button>
              {job.busy && <Loader2 className="w-5 h-5 animate-spin text-brand-muted" />}
            </div>
            {job.text && <p className="text-sm text-brand-body bg-surface-soft rounded-lg p-3">{job.text}</p>}
          </Card>

          <Card title="Backups" description="One file per day, kept 30 days, stored privately in Supabase. Passwords and two-step secrets are not included. Download links are valid for 10 minutes.">
            {!backups ? <Loader2 className="w-5 h-5 animate-spin text-brand-muted" /> : backups.length === 0 ? <p className="text-sm text-brand-muted">No backups yet. The first one is made tonight, or click “Back up now”.</p> : (
              <ul className="divide-y divide-brand-blue-100 text-sm">
                {backups.map(b => (
                  <li key={b.name} className="flex items-center justify-between py-2">
                    <span>{b.name.replace('.json', '')} {b.size ? <span className="text-brand-muted">· {Math.round(b.size / 1024)} KB</span> : null}</span>
                    {b.url && <a href={b.url} className="flex items-center gap-1 text-brand-blue-700 font-semibold hover:underline"><Download className="w-4 h-4" /> Download</a>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Activity log" description="Who signed in and what they changed. Kept in the database; only super admins can see it.">
            {!log ? <Loader2 className="w-5 h-5 animate-spin text-brand-muted" /> : log.length === 0 ? <p className="text-sm text-brand-muted">No activity yet.</p> : (
              <div className="overflow-x-auto max-h-[28rem] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white"><tr className="text-left text-brand-muted text-xs uppercase"><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Who</th><th className="py-2 pr-3">Action</th><th className="py-2">Details</th></tr></thead>
                  <tbody className="divide-y divide-brand-blue-100">
                    {log.map(r => (
                      <tr key={r.id} className={r.action.includes('failed') ? 'bg-red-50/50' : ''}>
                        <td className="py-2 pr-3 whitespace-nowrap text-xs text-brand-body">{new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="py-2 pr-3 text-xs">{r.admin_email ?? '—'}</td>
                        <td className="py-2 pr-3 whitespace-nowrap"><span className="flex items-center gap-1"><History className="w-3.5 h-3.5 text-brand-muted" />{ACTION_LABEL[r.action] ?? r.action}{r.entity && !['auth', 'cron', 'backups'].includes(r.entity) ? ` · ${r.entity.replace(/_/g, ' ')}` : ''}</span></td>
                        <td className="py-2 text-xs text-brand-body break-all">{r.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
