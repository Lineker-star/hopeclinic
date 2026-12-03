export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';

const BUCKET = 'hope-clinic-media';
const MAX_MB = 10;
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf',
};

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const form = await req.formData();
    const file = form.get('file') as File | null;
    const folder = String(form.get('folder') || 'general').replace(/[^a-z0-9_-]/gi, '').slice(0, 40) || 'general';
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    const ext = ALLOWED[file.type];
    // SVG is intentionally not allowed: it can carry scripts.
    if (!ext) return NextResponse.json({ error: `Invalid file type (${file.type || 'unknown'}). Allowed: JPEG, PNG, WebP, GIF, PDF` }, { status: 400 });
    if (file.size > MAX_MB * 1024 * 1024) return NextResponse.json({ error: `File too large. Max ${MAX_MB} MB` }, { status: 400 });

    const filename = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).upload(filename, buffer, { contentType: file.type, upsert: false });
    if (error) {
      const msg = /bucket not found/i.test(error.message)
        ? `Storage bucket "${BUCKET}" not found — create it (public) in Supabase Storage.`
        : error.message;
      return NextResponse.json({ error: msg }, { status: 500 });
    }
    const { data: { publicUrl } } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(data.path);
    return NextResponse.json({ url: publicUrl }, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
