export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { listRows, requireAdmin, dbError, isAdminRequest } from '@/lib/admin/crud';
import { supabaseAdmin } from '@/lib/supabase';
import { slugify } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug');
  if (!slug) return listRows('blog_posts', { order: 'published_at', ascending: false, publicFilter: { is_published: true } });
  try {
    const admin = await isAdminRequest();
    let q = supabaseAdmin.from('blog_posts').select('*').eq('slug', slug);
    if (!admin) q = q.eq('is_published', true);
    const { data, error } = await q.maybeSingle();
    if (error) return dbError(error);
    if (!data) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    return NextResponse.json(data);
  } catch (e) {
    return dbError(e);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const body = await req.json() as Record<string, unknown>;
    delete body.id; delete body.created_at; delete body.updated_at;
    body.slug = slugify(String(body.slug || body.title || `post-${Date.now()}`));
    // Newly published posts need a publish date (was missing → "Invalid Date" + broken sorting)
    if (body.is_published && !body.published_at) body.published_at = new Date().toISOString();
    if (!body.is_published) body.published_at = body.published_at ?? null;
    const { data, error } = await supabaseAdmin.from('blog_posts').insert(body).select().single();
    if (error) return dbError(error);
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
