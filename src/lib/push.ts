/**
 * Web push for the installable app (server only).
 *
 * VAPID keys: NEXT_PUBLIC_VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY if set in the environment;
 * otherwise generated once and kept in the private `app_secrets` table, so push works
 * with no setup. Subscriptions live in `push_subscriptions` (server-only table).
 */
import webpush from 'web-push';
import { supabaseAdmin } from './supabase';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  /** Asks the app to refresh its appointment list when it arrives */
  refresh?: boolean;
}

interface SubRow {
  id: string; endpoint: string; p256dh: string; auth: string; lang: string; failures: number;
}

const SUBJECT = 'mailto:hopeclinicbertoua@gmail.com';
let cached: { publicKey: string; privateKey: string } | null = null;

export async function getVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  if (cached) return cached;
  const envPub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPub && envPriv) return (cached = { publicKey: envPub, privateKey: envPriv });

  const read = async () => {
    const { data } = await supabaseAdmin.from('app_secrets').select('value').eq('key', 'vapid').maybeSingle();
    const v = data?.value as { publicKey?: string; privateKey?: string } | undefined;
    return v?.publicKey && v.privateKey ? { publicKey: v.publicKey, privateKey: v.privateKey } : null;
  };
  let keys = await read();
  if (!keys) {
    const fresh = webpush.generateVAPIDKeys();
    // ignoreDuplicates: if two servers race, both end up reading the same stored pair
    await supabaseAdmin.from('app_secrets').upsert({ key: 'vapid', value: fresh }, { onConflict: 'key', ignoreDuplicates: true });
    keys = (await read()) ?? fresh;
  }
  return (cached = keys);
}

async function deliver(rows: SubRow[], build: (lang: string) => PushPayload): Promise<{ sent: number; failed: number }> {
  if (!rows.length) return { sent: 0, failed: 0 };
  const keys = await getVapidKeys();
  webpush.setVapidDetails(SUBJECT, keys.publicKey, keys.privateKey);
  let sent = 0, failed = 0;
  const gone: string[] = [];
  await Promise.all(rows.map(async r => {
    const payload = build(r.lang === 'fr' ? 'fr' : 'en');
    try {
      await webpush.sendNotification(
        { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
        JSON.stringify({ ...payload, lang: r.lang }),
        { TTL: 60 * 60 * 24, urgency: 'high' },
      );
      sent++;
      if (r.failures) await supabaseAdmin.from('push_subscriptions').update({ failures: 0 }).eq('id', r.id);
    } catch (e) {
      failed++;
      const status = (e as { statusCode?: number }).statusCode;
      // 404/410: the browser dropped this subscription. Repeated errors: give up on it.
      if (status === 404 || status === 410 || r.failures >= 5) gone.push(r.id);
      else await supabaseAdmin.from('push_subscriptions').update({ failures: r.failures + 1 }).eq('id', r.id);
    }
  }));
  if (gone.length) await supabaseAdmin.from('push_subscriptions').delete().in('id', gone);
  return { sent, failed };
}

const COLS = 'id, endpoint, p256dh, auth, lang, failures';

/** Devices that follow this appointment (patients who turned on notifications for it). */
export async function pushToAppointment(reference: string, build: (lang: string) => PushPayload) {
  try {
    const { data } = await supabaseAdmin.from('push_subscriptions').select(COLS)
      .contains('appointment_refs', [reference]).contains('topics', ['updates']);
    return await deliver((data ?? []) as SubRow[], build);
  } catch (e) {
    console.error('[push] appointment', e);
    return { sent: 0, failed: 0 };
  }
}

/** Devices where an admin turned on staff alerts. */
export async function pushToStaff(payload: PushPayload) {
  try {
    const { data } = await supabaseAdmin.from('push_subscriptions').select(COLS).not('admin_id', 'is', null);
    return await deliver((data ?? []) as SubRow[], () => payload);
  } catch (e) {
    console.error('[push] staff', e);
    return { sent: 0, failed: 0 };
  }
}

/** Announcement to every device subscribed to clinic news (patients only, not staff-only devices). */
export async function pushToTopic(topic: 'news' | 'updates', build: (lang: string) => PushPayload) {
  const { data, error } = await supabaseAdmin.from('push_subscriptions').select(COLS).contains('topics', [topic]);
  if (error) throw error;
  return deliver((data ?? []) as SubRow[], build);
}

/* ── Patient wording (English / French) ── */

type Kind = 'CONFIRMED' | 'CANCELLED' | 'RESCHEDULED' | 'COMPLETED' | 'reminder' | 'received';

export function appointmentPush(kind: Kind, a: { reference_number: string; appointment_date: string; appointment_time: string }) {
  return (lang: string): PushPayload => {
    const fr = lang === 'fr';
    const d = new Date(`${a.appointment_date}T12:00:00Z`).toLocaleDateString(fr ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    const when = `${d} · ${a.appointment_time.slice(0, 5)}`;
    const url = `${fr ? '/fr' : ''}/my-appointments?ref=${encodeURIComponent(a.reference_number)}`;
    const t: Record<Kind, [string, string]> = fr ? {
      received: ['Demande reçue', `${a.reference_number} · ${when}. Nous vous confirmerons bientôt.`],
      CONFIRMED: ['Rendez-vous confirmé ✅', `${when} — arrivez 15 min avant. Réf. ${a.reference_number}`],
      CANCELLED: ['Rendez-vous annulé', `${when} (réf. ${a.reference_number}). Touchez pour reprendre rendez-vous.`],
      RESCHEDULED: ['Rendez-vous déplacé', `Nouvelle date : ${when}. Réf. ${a.reference_number}`],
      COMPLETED: ['Merci de votre visite', 'Donnez-nous votre avis en 1 minute.'],
      reminder: ['Rappel : rendez-vous demain', `${when} à Hope Clinic Koumé. Empêché ? Annulez dans l’application.`],
    } : {
      received: ['Request received', `${a.reference_number} · ${when}. We will confirm soon.`],
      CONFIRMED: ['Appointment confirmed ✅', `${when} — please arrive 15 min early. Ref ${a.reference_number}`],
      CANCELLED: ['Appointment cancelled', `${when} (ref ${a.reference_number}). Tap to book again.`],
      RESCHEDULED: ['Appointment moved', `New time: ${when}. Ref ${a.reference_number}`],
      COMPLETED: ['Thank you for your visit', 'Tell us how it went in 1 minute.'],
      reminder: ['Reminder: appointment tomorrow', `${when} at Hope Clinic Koumé. Can't come? Cancel in the app.`],
    };
    const [title, body] = t[kind];
    return { title, body, url, tag: `appt-${a.reference_number}`, refresh: true };
  };
}

/** One device (e.g. to confirm that notifications are now on). */
export async function pushToEndpoint(endpoint: string, build: (lang: string) => PushPayload) {
  try {
    const { data } = await supabaseAdmin.from('push_subscriptions').select(COLS).eq('endpoint', endpoint);
    return await deliver((data ?? []) as SubRow[], build);
  } catch (e) {
    console.error('[push] endpoint', e);
    return { sent: 0, failed: 0 };
  }
}
