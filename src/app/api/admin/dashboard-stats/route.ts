export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { requireAdmin } from '@/lib/admin/crud';
import { clinicNow } from '@/lib/booking';

const EMPTY = {
  appointments: 0, appointmentsThisMonth: 0, appointmentsToday: 0, pendingAppointments: 0,
  unreadMessages: 0, newsletterSubscribers: 0, doctors: 0, staff: 0, publishedPosts: 0,
  galleryItems: 0, locations: 0, testimonials: 0, recentAppointments: [], recentMessages: [],
};

export async function GET() {
  const auth = await requireAdmin();
  if (auth) return auth;
  if (!isAdminDbConfigured()) return NextResponse.json({ ...EMPTY, database: 'not_configured' });
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const today = clinicNow(now).date; // clinic time, not UTC
    const c = (t: string) => supabaseAdmin.from(t).select('id', { count: 'exact', head: true });
    const r = await Promise.all([
      c('appointments'),
      c('appointments').gte('created_at', monthStart),
      c('appointments').eq('appointment_date', today),
      c('appointments').eq('status', 'PENDING'),
      c('contact_messages').eq('is_read', false).neq('subject', 'Newsletter Subscription'),
      c('contact_messages').eq('subject', 'Newsletter Subscription'),
      c('doctors').eq('is_active', true),
      c('staff').eq('is_active', true),
      c('blog_posts').eq('is_published', true),
      c('gallery_items').eq('is_active', true),
      c('hope_clinic_locations'),
      c('testimonials').eq('is_active', true),
      supabaseAdmin.from('appointments').select('id, reference_number, patient_name, appointment_date, appointment_time, status, created_at').order('created_at', { ascending: false }).limit(5),
      supabaseAdmin.from('contact_messages').select('id, name, subject, is_read, created_at').neq('subject', 'Newsletter Subscription').order('created_at', { ascending: false }).limit(5),
    ]);
    const firstError = r.find(x => x.error)?.error;
    if (firstError && /fetch failed|ENOTFOUND/i.test(firstError.message)) {
      return NextResponse.json({ ...EMPTY, database: 'unreachable' });
    }
    return NextResponse.json({
      appointments: r[0].count ?? 0,
      appointmentsThisMonth: r[1].count ?? 0,
      appointmentsToday: r[2].count ?? 0,
      pendingAppointments: r[3].count ?? 0,
      unreadMessages: r[4].count ?? 0,
      newsletterSubscribers: r[5].count ?? 0,
      doctors: r[6].count ?? 0,
      staff: r[7].count ?? 0,
      publishedPosts: r[8].count ?? 0,
      galleryItems: r[9].count ?? 0,
      locations: r[10].count ?? 0,
      testimonials: r[11].count ?? 0,
      recentAppointments: r[12].data ?? [],
      recentMessages: r[13].data ?? [],
      database: 'ok',
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ...EMPTY, database: 'unreachable' });
  }
}
