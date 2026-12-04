export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isUuid } from '@/lib/admin/crud';
import { ACTIVE_STATUSES, SLOT_CAPACITY, TIME_SLOTS, dateProblem, isSlotPast } from '@/lib/booking';

/**
 * Which time slots can still be booked on a date (optionally for one doctor).
 * Returns no patient data: only per-slot availability.
 */
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get('date') ?? '';
  const doctor = req.nextUrl.searchParams.get('doctor');
  const problem = dateProblem(date);
  if (problem) return NextResponse.json({ date, closed: true, message: problem, slots: [] }, { headers: { 'Cache-Control': 'no-store' } });

  const taken = new Map<string, { total: number; doctor: boolean }>();
  let live = true;
  try {
    const { data, error } = await supabaseAdmin.from('appointments')
      .select('appointment_time, doctor_id')
      .eq('appointment_date', date)
      .in('status', [...ACTIVE_STATUSES]);
    if (error) throw error;
    for (const r of data ?? []) {
      const t = String(r.appointment_time).slice(0, 5);
      const cur = taken.get(t) ?? { total: 0, doctor: false };
      cur.total += 1;
      if (doctor && isUuid(doctor) && r.doctor_id === doctor) cur.doctor = true;
      taken.set(t, cur);
    }
  } catch {
    live = false; // database unreachable: still show slots, booking falls back to WhatsApp
  }

  const slots = TIME_SLOTS.map(time => {
    const t = taken.get(time);
    if (isSlotPast(date, time)) return { time, available: false, reason: 'past' as const };
    if (t?.doctor) return { time, available: false, reason: 'doctor_busy' as const };
    if ((t?.total ?? 0) >= SLOT_CAPACITY) return { time, available: false, reason: 'full' as const };
    return { time, available: true, left: SLOT_CAPACITY - (t?.total ?? 0) };
  });

  return NextResponse.json({ date, closed: false, live, slots }, { headers: { 'Cache-Control': 'no-store' } });
}
