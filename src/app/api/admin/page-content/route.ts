export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { getAdminSession } from '@/lib/admin/auth';
import { audit } from '@/lib/admin/audit';
import type { HomeContent } from '@/lib/home-content';
import { PAGES, isPageId, type PageId } from '@/lib/pages';
import { forgetPages } from '@/lib/server-content';
import { forgetKnowledge } from '@/lib/chatbot-server';

/** Live editor (Admin → Homepage, About Page): read, publish, and go back to an earlier version. `page` says which one. */
const KEEP = 20;
interface Version { at: string; by: string; content: HomeContent }

async function current(page: PageId) {
  const { setting, history, older, resolve } = PAGES[page];
  const { data, error } = await supabaseAdmin.from('site_settings').select('key, value, updated_at').in('key', [setting, history, ...older]);
  if (error) throw error;
  const map = Object.fromEntries((data ?? []).map(r => [r.key as string, r.value as unknown]));
  return {
    content: resolve(map),
    base: (data ?? []).find(r => r.key === setting)?.updated_at as string | undefined ?? null,
    history: (Array.isArray(map[history]) ? map[history] : []) as Version[],
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const page = req.nextUrl.searchParams.get('page');
  if (!isPageId(page)) return NextResponse.json({ error: 'Unknown page' }, { status: 400 });
  try {
    const c = await current(page);
    const n = req.nextUrl.searchParams.get('version');
    if (n !== null) {
      const v = c.history.find(h => h.at === n);
      return v ? NextResponse.json({ content: PAGES[page].normalize(v.content) }) : NextResponse.json({ error: 'Version not found' }, { status: 404 });
    }
    return NextResponse.json({ ...c, history: c.history.map(({ at, by }) => ({ at, by })) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return dbError(e); }
}

/** Publish: { page, content, base, force }. `base` is the version the editor started from, so two admins never overwrite each other unknowingly. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const raw = await req.text();
    if (raw.length > 900_000) return NextResponse.json({ error: 'The page is too large to save.' }, { status: 413 });
    const body = JSON.parse(raw) as { page?: unknown; content?: unknown; base?: string | null; force?: boolean };
    const content = body.content as Partial<HomeContent> | undefined;
    if (!content || typeof content !== 'object' || !Array.isArray(content.layout) || !content.sections) return NextResponse.json({ error: 'Nothing to publish' }, { status: 400 });

    const page = body.page;
    if (!isPageId(page)) return NextResponse.json({ error: 'Unknown page' }, { status: 400 });
    const def = PAGES[page];
    const before = await current(page);
    if (!body.force && (body.base ?? null) !== before.base) return NextResponse.json({ error: 'Someone else published this page while you were editing.', code: 'CONFLICT' }, { status: 409 });

    const next = def.normalize(content);
    const now = new Date().toISOString();
    const who = (await getAdminSession())?.email ?? 'admin';
    // Newest first; the very first publish also keeps the page as it was before this editor existed
    const past = before.history.length ? before.history : [{ at: new Date(Date.parse(now) - 1000).toISOString(), by: 'before the first change', content: before.content }];
    const history: Version[] = [{ at: now, by: who, content: next }, ...past].slice(0, KEEP);
    const { data, error } = await supabaseAdmin.from('site_settings').upsert([
      { key: def.setting, value: next, updated_at: now },
      { key: def.history, value: history, updated_at: now },
      ...def.legacy(next).map(x => ({ ...x, updated_at: now })), // also wakes up the pages visitors have open
    ], { onConflict: 'key' }).select('key, updated_at');
    if (error) return dbError(error);

    forgetPages(); forgetKnowledge();
    revalidatePath('/', 'layout'); // header and footer are on every page
    const changed = [...Object.keys(next.sections).filter(k => JSON.stringify(next.sections[k]) !== JSON.stringify(before.content.sections[k])), ...(JSON.stringify([next.layout, next.blocks]) !== JSON.stringify([before.content.layout, before.content.blocks]) ? ['order or blocks'] : [])];
    await audit('settings', 'site_settings', def.setting, `${def.title} published: ${changed.join(', ') || 'no change'}`);
    return NextResponse.json({ ok: true, content: next, base: data?.find(r => r.key === def.setting)?.updated_at ?? now, history: history.map(({ at, by }) => ({ at, by })) });
  } catch (e) {
    if (e instanceof SyntaxError) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    return dbError(e);
  }
}
