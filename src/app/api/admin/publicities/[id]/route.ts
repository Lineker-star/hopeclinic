export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError, updateRow, deleteRow, parseId, isUuid } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';
import { normalizePublicity, toRow } from '@/lib/publicity';

type Params = Promise<{ id: string }>;

/**
 * Admin: update a publicity.
 *  - full object → saved (normalised)
 *  - { action: 'show_again' } → version + 1 (visitors who closed it see it again)
 *  - { action: 'reset_stats' } → counters back to zero
 *  - { status } or { priority } alone → quick change from the list
 */
export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  if (!isUuid(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const body = await req.json() as Record<string, unknown>;
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    if (body.action === 'show_again' || body.action === 'reset_stats') {
      const { data: cur, error } = await supabaseAdmin.from('publicities').select('name, version').eq('id', id).maybeSingle();
      if (error) return dbError(error);
      if (!cur) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (body.action === 'show_again') {
        await supabaseAdmin.from('publicities').update({ version: (cur.version ?? 1) + 1, updated_at: new Date().toISOString() }).eq('id', id);
      } else {
        await supabaseAdmin.from('publicities').update({ views: 0, clicks: 0, closes: 0 }).eq('id', id);
        await supabaseAdmin.from('publicity_stats').delete().eq('publicity_id', id);
      }
      await audit('update', 'publicities', id, `${cur.name} · ${body.action === 'show_again' ? 'shown again to everyone' : 'statistics reset'}`);
      return NextResponse.json({ ok: true });
    }
    const keys = Object.keys(body);
    if (keys.length && keys.every(k => k === 'status' || k === 'priority')) {
      const quick: Record<string, unknown> = {};
      if (['draft', 'active', 'paused'].includes(String(body.status))) quick.status = body.status;
      if (Number.isFinite(Number(body.priority))) quick.priority = Math.round(Number(body.priority));
      return updateRow('publicities', id, quick);
    }
    return updateRow('publicities', id, toRow(normalizePublicity({ ...body, id })));
  } catch (e) {
    return dbError(e);
  }
}

export const DELETE = async (_: NextRequest, { params }: { params: Params }) => deleteRow('publicities', await parseId(params));
