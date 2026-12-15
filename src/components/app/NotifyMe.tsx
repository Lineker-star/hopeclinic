'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellRing, Loader2, CalendarCheck } from 'lucide-react';
import { APP, type AppLang } from '@/lib/app-i18n';
import { BOXES } from '@/lib/page-texts';
import { useHomeWords } from '@/components/home/HomeContent';
import { followAppointment, pushSupported, isIos, isStandalone } from '@/lib/push-client';
import { saveAppointment, patchAppointment, loadAppointments } from '@/lib/my-appointments';
import { localizeMessage } from '@/lib/i18n-booking';

interface Props {
  lang: AppLang;
  reference: string;
  email: string;
  date: string;
  time: string;
  status?: string;
  label?: string;
}

/**
 * Saves the booking in "My appointments" on this device and offers push notifications
 * for it. Used on the booking confirmation and on the tracker.
 */
export default function NotifyMe({ lang, reference, email, date, time, status = 'PENDING', label }: Props) {
  const t = { ...APP[lang], ...useHomeWords('booking_boxes', BOXES[lang]).notify };
  const lp = lang === 'fr' ? '/fr' : '';
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [canPush, setCanPush] = useState(true);

  useEffect(() => {
    if (!reference || !email) return;
    saveAppointment({ reference, email: email.toLowerCase(), date, time: time.slice(0, 5), status, ...(label ? { label } : {}), updatedAt: new Date().toISOString() });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads device storage after mount
    setOn(Boolean(loadAppointments().find(a => a.reference === reference)?.notify));
    setCanPush(pushSupported() || (isIos() && !isStandalone()));
  }, [reference, email, date, time, status, label]);

  const enable = async () => {
    setBusy(true); setMsg('');
    try {
      const r = await followAppointment(lang, reference, email, true);
      if (r.ok) { setOn(true); patchAppointment(reference, { notify: true }); }
      else setMsg(r.state === 'ios-needs-install' ? t.pushIos : r.state === 'denied' ? t.pushDenied : r.state === 'unsupported' ? t.pushUnsupported : localizeMessage(lang, r.error ?? t.pushUnsupported));
    } catch { setMsg(t.pushUnsupported); } finally { setBusy(false); }
  };

  return (
    <div className="bg-surface-soft border border-brand-blue-100 rounded-xl p-3 text-left text-sm space-y-2" translate={lang === 'fr' ? 'no' : undefined}>
      <p className="flex items-center gap-2 text-brand-ink">
        <CalendarCheck className="w-4 h-4 shrink-0" />
        <span className="flex-1">{t.savedToDevice} <Link href={`${lp}/my-appointments`} className="font-semibold underline">{t.myTitle}</Link></span>
      </p>
      {canPush && (on ? (
        <p className="flex items-center gap-2 text-emerald-700 font-semibold"><BellRing className="w-4 h-4" /> {t.notifyOn}</p>
      ) : (
        <div className="flex items-center gap-2">
          <p className="flex-1 text-xs text-brand-body">{t.notifyHelp}</p>
          <button type="button" onClick={enable} disabled={busy} className="shrink-0 inline-flex items-center gap-1.5 bg-brand-blue-600 text-white text-xs font-bold px-3 py-2 rounded-lg disabled:opacity-60">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />} {t.notifyOff}
          </button>
        </div>
      ))}
      {msg && <p className="text-xs text-brand-body">{msg}</p>}
    </div>
  );
}
