export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { generateReference } from '@/lib/utils';

// Admin only — appointments contain patient personal data.
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get('status');
    // Optional appointment-date range (calendar / reception view): ?from=YYYY-MM-DD&to=YYYY-MM-DD
    const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('from') ?? '') ? sp.get('from') : null;
    const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('to') ?? '') ? sp.get('to') : null;
    const build = (select: string) => {
      let q = supabaseAdmin.from('appointments').select(select);
      if (status) q = q.eq('status', status);
      if (sp.get('payment') === 'reported') q = q.eq('payment_status', 'PENDING');
      if (from) q = q.gte('appointment_date', from);
      if (to) q = q.lte('appointment_date', to);
      return from || to
        ? q.order('appointment_date', { ascending: true }).order('appointment_time', { ascending: true })
        : q.order('created_at', { ascending: false });
    };
    let { data, error } = await build('*, doctor:doctors(name,title_prefix), department:departments(name)');
    if (error && /relationship|foreign/i.test(error.message)) {
      // Fallback when FK relationships are not set up
      ({ data, error } = await build('*'));
    }
    if (error) return dbError(error);
    return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const body = await req.json();
    const { data, error } = await supabaseAdmin.from('appointments')
      .insert({ ...body, reference_number: body.reference_number || generateReference() })
      .select().single();
    if (error) return dbError(error);
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
