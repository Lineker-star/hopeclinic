export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { getRow, deleteRow, parseId, requireAdmin, dbError } from '@/lib/admin/crud';
import { supabaseAdmin } from '@/lib/supabase';
import { slugify } from '@/lib/utils';

type Params = Promise<{ id: string }>;

export const GET = async (_: NextRequest, { params }: { params: Params }) =>
  getRow('blog_posts', await parseId(params), { is_published: true });

export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const id = await parseId(params);
  try {
    const body = await req.json() as Record<string, unknown>;
    delete body.id; delete body.created_at;
    if (typeof body.slug === 'string') body.slug = slugify(body.slug);
    // Keep the original publish date when re-saving; set it only on first publish.
    if (body.is_published === true) {
      const { data: current } = await supabaseAdmin.from('blog_posts').select('published_at').eq('id', id).maybeSingle();
      body.published_at = current?.published_at ?? new Date().toISOString();
    }
    const { data, error } = await supabaseAdmin.from('blog_posts')
      .update({ ...body, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) return dbError(error);
    return NextResponse.json(data);
  } catch (e) {
    return dbError(e);
  }
}

export const DELETE = async (_: NextRequest, { params }: { params: Params }) => deleteRow('blog_posts', await parseId(params));
