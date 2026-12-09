export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getAdminSession } from '@/lib/admin/auth';
import { audit } from '@/lib/admin/audit';
import { safeEqual } from '@/lib/admin/auth';
import { ACTIVE_STATUSES, CLINIC_LOCATION, addDaysISO, clinicNow, googleCalendarUrl } from '@/lib/booking';
import { sendReminder } from '@/lib/email';
import { smsPatient } from '@/lib/sms';
import { getChatbotConfig } from '@/lib/chatbot-server';
import { pushToAppointment, appointmentPush } from '@/lib/push';

/**
 * Daily job (Vercel Cron, see vercel.json; also runnable by an admin):
 *  1. reminders for tomorrow's appointments (email + SMS when configured), once each
 *  2. JSON backup of the database into the private "hope-clinic-backups" bucket (30 days kept)
 *
 * Scheduled by .github/workflows/daily-job.yml (16:00 UTC).
 * Auth: with CRON_SECRET set, callers must send "Authorization: Bearer <CRON_SECRET>".
 * Without it, the cron user agent is accepted; every step is idempotent.
 */
async function authorised(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  if (secret) { if (safeEqual(auth, `Bearer ${secret}`)) return 'cron'; }
  else if (/vercel-cron/i.test(req.headers.get('user-agent') ?? '')) return 'cron';
  return (await getAdminSession()) ? 'admin' : null;
}

const BACKUP_BUCKET = 'hope-clinic-backups';
const BACKUP_TABLES = [
  'appointments', 'contact_messages', 'site_settings', 'departments', 'services', 'doctors', 'staff', 'blog_posts',
  'gallery_items', 'hope_clinic_locations', 'news_bar', 'testimonials', 'partners', 'hero_images', 'admin_users', 'admin_audit',
];
const SECRET_COLUMNS = new Set(['password_hash', 'totp_secret', 'otp_secret']);

async function runReminders() {
  const tomorrow = addDaysISO(clinicNow().date, 1);
  const { data, error } = await supabaseAdmin.from('appointments')
    .select('id, reference_number, patient_name, patient_email, patient_phone, appointment_date, appointment_time, status, notes, language')
    .eq('appointment_date', tomorrow).in('status', [...ACTIVE_STATUSES]).is('reminder_sent_at', null).limit(300);
  if (error) return { date: tomorrow, error: error.message };
  let sent = 0, skipped = 0;
  for (const a of data ?? []) {
    const info = {
      reference_number: String(a.reference_number), patient_name: String(a.patient_name), patient_email: String(a.patient_email),
      patient_phone: a.patient_phone as string | null, appointment_date: String(a.appointment_date), appointment_time: String(a.appointment_time).slice(0, 5),
      status: String(a.status), notes: a.notes as string | null, lang: (a.language as string | null) ?? 'en',
    };
    const calendarUrl = googleCalendarUrl({
      reference: info.reference_number, date: info.appointment_date, time: info.appointment_time,
      title: 'Hope Clinic Koumé appointment', details: `Ref ${info.reference_number}`, location: CLINIC_LOCATION,
    });
    const [mail, sms, push] = await Promise.all([
      sendReminder({ ...info, calendarUrl }), smsPatient('reminder', info),
      pushToAppointment(info.reference_number, appointmentPush('reminder', info)),
    ]);
    if (mail || sms || push.sent > 0) {
      sent++;
      await supabaseAdmin.from('appointments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id);
    } else skipped++;
  }
  return { date: tomorrow, due: data?.length ?? 0, sent, skipped };
}

async function fetchAll(table: string) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin.from(table).select('*').range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => !SECRET_COLUMNS.has(k))));
}

async function runBackup() {
  const date = clinicNow().date;
  const tables: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  const errors: string[] = [];
  for (const t of BACKUP_TABLES) {
    try { tables[t] = await fetchAll(t); counts[t] = tables[t].length; } catch (e) { errors.push(e instanceof Error ? e.message : String(e)); }
  }
  const file = `daily/${date}.json`;
  const body = JSON.stringify({ created_at: new Date().toISOString(), counts, tables });
  const { error } = await supabaseAdmin.storage.from(BACKUP_BUCKET).upload(file, body, { contentType: 'application/json', upsert: true });
  if (error) return { file, error: error.message, errors };

  // Keep 30 days
  const { data: list } = await supabaseAdmin.storage.from(BACKUP_BUCKET).list('daily', { limit: 200, sortBy: { column: 'name', order: 'asc' } });
  const cutoff = addDaysISO(date, -30);
  const old = (list ?? []).map(f => f.name).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n) && n.slice(0, 10) < cutoff).map(n => `daily/${n}`);
  if (old.length) await supabaseAdmin.storage.from(BACKUP_BUCKET).remove(old);
  return { file, bytes: body.length, counts, removed: old.length, errors };
}

/** Delete chat conversations older than the retention set in Admin → AI Assistant. */
async function runChatCleanup() {
  const cfg = await getChatbotConfig();
  const cutoff = new Date(Date.now() - cfg.retention_days * 86_400_000).toISOString();
  const { error, count } = await supabaseAdmin.from('chat_conversations').delete({ count: 'exact' }).lt('updated_at', cutoff);
  return error ? { skipped: error.message } : { deleted: count ?? 0, retention_days: cfg.retention_days };
}

export async function GET(req: NextRequest) {
  const who = await authorised(req);
  if (!who) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const only = req.nextUrl.searchParams.get('only'); // reminders | backup
  const result: Record<string, unknown> = { ranBy: who, at: new Date().toISOString() };
  if (only !== 'backup') { try { result.reminders = await runReminders(); } catch (e) { result.reminders = { error: String(e) }; } }
  if (only !== 'reminders') { try { result.backup = await runBackup(); } catch (e) { result.backup = { error: String(e) }; } }
  if (!only) { try { result.chat = await runChatCleanup(); } catch (e) { result.chat = { error: String(e) }; } }
  if (who === 'admin') await audit('run_daily_job', 'cron', only ?? 'all', JSON.stringify(result).slice(0, 400));
  return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
