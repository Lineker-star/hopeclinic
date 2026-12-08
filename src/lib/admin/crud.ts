/**
 * Shared CRUD helpers for admin API routes.
 * All operations use supabaseAdmin (service role — bypasses RLS), so every
 * write is gated by requireAdmin().
 */
import { NextResponse } from 'next/server';
import { supabaseAdmin, DatabaseNotConfiguredError } from '@/lib/supabase';
import { getAdminSession, type AdminSession } from './auth';
import { audit, describeChange } from './audit';

export type Table =
  | 'news_bar'
  | 'departments'
  | 'services'
  | 'doctors'
  | 'staff'
  | 'blog_posts'
  | 'gallery_items'
  | 'hope_clinic_locations'
  | 'appointments'
  | 'contact_messages'
  | 'testimonials'
  | 'partners'
  | 'site_settings'
  | 'admin_users'
  | 'publicities';

/** Turn any thrown/returned DB error into a clean JSON response. */
export function dbError(err: unknown, status = 500) {
  if (err instanceof DatabaseNotConfiguredError) {
    return NextResponse.json({ error: 'Database not configured', code: 'DB_NOT_CONFIGURED' }, { status: 503 });
  }
  const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? String(err);
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|getaddrinfo|network/i.test(msg)) {
    return NextResponse.json({ error: 'Database unreachable', code: 'DB_UNREACHABLE' }, { status: 503 });
  }
  return NextResponse.json({ error: msg }, { status });
}

/** Require a valid admin session — returns null on success, NextResponse on failure */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return null;
}

export async function requireSuperAdmin(): Promise<{ session: AdminSession | null; error: NextResponse | null }> {
  const session = await getAdminSession();
  if (!session) return { session: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (session.role !== 'super_admin') {
    return { session, error: NextResponse.json({ error: 'Super admin only' }, { status: 403 }) };
  }
  return { session, error: null };
}

export async function isAdminRequest(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

/** Remove keys that must never be written by the client. */
function clean(body: Record<string, unknown>, isInsert: boolean) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body ?? {})) {
    if (k === 'created_at' || k === 'updated_at') continue;
    if (k === 'id' && (isInsert ? !v || !/^[0-9a-f-]{36}$/i.test(String(v)) : true)) continue;
    if (v === undefined) continue;
    // Embedded relations returned by selects (e.g. doctor:doctors(...)) are not columns
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && (k === 'doctor' || k === 'department')) continue;
    out[k] = v;
  }
  return out;
}

/**
 * GET: list rows. Admin sessions see everything; public visitors only see
 * rows matching `publicFilter` (e.g. is_active / is_published).
 */
/** Columns only admins may read (stripped from public responses). */
const PRIVATE_COLUMNS: Partial<Record<string, string[]>> = { doctors: ['notify_email'] };
const publicView = (table: string, row: unknown) => {
  const hide = PRIVATE_COLUMNS[table];
  if (!hide || !row || typeof row !== 'object') return row;
  const copy = { ...(row as Record<string, unknown>) };
  for (const k of hide) delete copy[k];
  return copy;
};

export async function listRows(
  table: Table,
  options: {
    select?: string;
    order?: string;
    ascending?: boolean;
    publicFilter?: Record<string, unknown>;
  } = {},
) {
  const { select = '*', order = 'order_index', ascending = true, publicFilter } = options;
  try {
    const admin = publicFilter ? await isAdminRequest() : true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabaseAdmin.from(table).select(select);
    if (!admin && publicFilter) for (const [k, v] of Object.entries(publicFilter)) q = q.eq(k, v);
    q = q.order(order, { ascending, nullsFirst: false });
    const { data, error } = await q;
    if (error) return dbError(error);
    const rows = admin ? (data ?? []) : (data ?? []).map((r: unknown) => publicView(table, r));
    return NextResponse.json(rows, {
      headers: admin ? { 'Cache-Control': 'no-store' } : { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' },
    });
  } catch (e) {
    return dbError(e);
  }
}

/** POST: insert a row */
export async function insertRow(table: Table, body: Record<string, unknown>) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const { data, error } = await supabaseAdmin.from(table).insert(clean(body, true)).select().single();
    if (error) return dbError(error);
    await audit('create', table, String((data as { id?: unknown })?.id ?? ''), labelOf(data));
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}

/** PUT: update a row by id. Retries without updated_at for tables that lack it. */
export async function updateRow(table: Table, id: string, body: Record<string, unknown>) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const payload = clean(body, false);
    let res = await supabaseAdmin.from(table).update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (res.error && /updated_at/i.test(res.error.message)) {
      res = await supabaseAdmin.from(table).update(payload).eq('id', id).select().single();
    }
    if (res.error) return dbError(res.error);
    await audit('update', table, id, [labelOf(res.data), describeChange(body)].filter(Boolean).join(' · '));
    return NextResponse.json(res.data);
  } catch (e) {
    return dbError(e);
  }
}

/** DELETE: remove a row by id */
export async function deleteRow(table: Table, id: string) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const { data: before } = await supabaseAdmin.from(table).select('*').eq('id', id).maybeSingle();
    const { error } = await supabaseAdmin.from(table).delete().eq('id', id);
    if (error) return dbError(error);
    await audit('delete', table, id, labelOf(before));
    return NextResponse.json({ success: true });
  } catch (e) {
    return dbError(e);
  }
}

/** GET one row by id (admin sees all; public must match publicFilter). */
export async function getRow(table: Table, id: string, publicFilter?: Record<string, unknown>) {
  try {
    const admin = publicFilter ? await isAdminRequest() : true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabaseAdmin.from(table).select('*').eq('id', id);
    if (!admin && publicFilter) for (const [k, v] of Object.entries(publicFilter)) q = q.eq(k, v);
    const { data, error } = await q.maybeSingle();
    if (error) return dbError(error);
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(admin ? data : publicView(table, data));
  } catch (e) {
    return dbError(e);
  }
}

/** Parse id from params (Next.js 15+ params are a Promise) */
export async function parseId(params: Promise<{ id: string }>): Promise<string> {
  const { id } = await params;
  return id;
}

export const isUuid = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** A readable label for a row in the activity log. */
function labelOf(row: unknown): string | null {
  const r = (row ?? {}) as Record<string, unknown>;
  const v = r.reference_number ?? r.title ?? r.name ?? r.patient_name ?? r.email ?? r.key ?? r.text ?? r.slug;
  return v ? String(v).slice(0, 120) : null;
}
