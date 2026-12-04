export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { publicRules } from '@/lib/booking';
import { getBookingRules, getDayAvailability } from '@/lib/booking-server';

/**
 * GET ?date=YYYY-MM-DD[&doctor=<id>][&department=<id>] → which slots can still be booked.
 * GET without a date → the public booking rules (opening days, closed dates, slots).
 * Never returns patient data.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const rules = await getBookingRules();
  const date = q.get('date');
  if (!date) return NextResponse.json({ rules: publicRules(rules) }, { headers: { 'Cache-Control': 'no-store' } });
  const day = await getDayAvailability(date, { doctorId: q.get('doctor'), departmentId: q.get('department') }, rules);
  return NextResponse.json(day, { headers: { 'Cache-Control': 'no-store' } });
}
