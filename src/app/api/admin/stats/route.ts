export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { addDaysISO, clinicNow } from '@/lib/booking';

/** Booking statistics for Admin → Statistics. ?days=7|30|90|365 (by appointment date). */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const days = [7, 30, 90, 365].includes(Number(req.nextUrl.searchParams.get('days'))) ? Number(req.nextUrl.searchParams.get('days')) : 30;
  const today = clinicNow().date;
  const from = addDaysISO(today, -(days - 1));

  try {
    const rows: Record<string, unknown>[] = [];
    for (let off = 0; ; off += 1000) {
      const { data, error } = await supabaseAdmin.from('appointments')
        .select('appointment_date, status, notes, department_id, created_at, feedback_rating, reminder_sent_at, payment_status, payment_amount, language')
        .gte('appointment_date', from).lte('appointment_date', today)
        .range(off, off + 999);
      if (error) return dbError(error);
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const { data: depts } = await supabaseAdmin.from('departments').select('id, name');
    const deptName = new Map<string, string>((depts ?? []).map(d => [String(d.id), String(d.name)]));

    const perDay = new Map<string, number>();
    for (let i = 0; i < days; i++) perDay.set(addDaysISO(from, i), 0);
    const byStatus: Record<string, number> = {};
    const byService = new Map<string, number>();
    let campaign = 0, reminders = 0, ratingSum = 0, ratingCount = 0, paidTotal = 0, paidCount = 0, french = 0;

    for (const r of rows) {
      const d = String(r.appointment_date);
      perDay.set(d, (perDay.get(d) ?? 0) + 1);
      const st = String(r.status ?? 'PENDING');
      byStatus[st] = (byStatus[st] ?? 0) + 1;
      const notes = String(r.notes ?? '');
      if (/Campaign:/i.test(notes)) campaign++;
      const svc: string = (r.department_id ? deptName.get(String(r.department_id)) : undefined)
        || notes.match(/Department:\s*([^·]+)/)?.[1]?.trim()
        || (/Campaign:/i.test(notes) ? 'Health campaign' : 'Not specified');
      byService.set(svc, (byService.get(svc) ?? 0) + 1);
      if (r.reminder_sent_at) reminders++;
      if (typeof r.feedback_rating === 'number') { ratingSum += r.feedback_rating; ratingCount++; }
      if (r.payment_status === 'PAID') { paidCount++; paidTotal += Number(r.payment_amount ?? 0); }
      if (r.language === 'fr') french++;
    }

    const total = rows.length;
    const pastDone = (byStatus.COMPLETED ?? 0) + (byStatus.NO_SHOW ?? 0);
    return NextResponse.json({
      days, from, to: today, total,
      perDay: [...perDay.entries()].map(([date, count]) => ({ date, count })),
      byStatus,
      byService: [...byService.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      campaign, reminders, french,
      noShowRate: pastDone ? (byStatus.NO_SHOW ?? 0) / pastDone : null,
      cancelRate: total ? (byStatus.CANCELLED ?? 0) / total : null,
      avgRating: ratingCount ? ratingSum / ratingCount : null, ratingCount,
      paidCount, paidTotal,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}
