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
    const status = req.nextUrl.searchParams.get('status');
    let q = supabaseAdmin.from('appointments')
      .select('*, doctor:doctors(name,title_prefix), department:departments(name)')
      .order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    let { data, error } = await q;
    if (error && /relationship|foreign/i.test(error.message)) {
      // Fallback when FK relationships are not set up
      let q2 = supabaseAdmin.from('appointments').select('*').order('created_at', { ascending: false });
      if (status) q2 = q2.eq('status', status);
      ({ data, error } = await q2);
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
