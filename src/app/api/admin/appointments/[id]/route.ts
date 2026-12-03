export const dynamic = 'force-dynamic';
import { NextRequest, after } from 'next/server';
import { updateRow, deleteRow, parseId } from '@/lib/admin/crud';
import { supabaseAdmin } from '@/lib/supabase';
import { canEmailPatients, sendStatusUpdate } from '@/lib/email';

type Params = Promise<{ id: string }>;

export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  const body = await req.json();

  // Remember the old status so the patient is emailed only when it actually changes.
  let previousStatus: string | null = null;
  if (typeof body?.status === 'string' && canEmailPatients()) {
    const { data } = await supabaseAdmin.from('appointments').select('status').eq('id', id).maybeSingle();
    previousStatus = (data?.status as string | undefined) ?? null;
  }

  const res = await updateRow('appointments', id, body);

  if (res.ok && previousStatus !== null && previousStatus !== body.status) {
    const row = await res.clone().json().catch(() => null);
    if (row?.patient_email) {
      after(() => sendStatusUpdate({
        status: String(row.status),
        reference_number: String(row.reference_number ?? ''),
        patient_name: String(row.patient_name ?? ''),
        patient_email: String(row.patient_email),
        appointment_date: String(row.appointment_date ?? ''),
        appointment_time: String(row.appointment_time ?? ''),
      }));
    }
  }
  return res;
}

export const DELETE = async (_: NextRequest, { params }: { params: Params }) => deleteRow('appointments', await parseId(params));
