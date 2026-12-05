export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getVapidKeys } from '@/lib/push';

/** Public VAPID key the browser needs to subscribe. */
export async function GET() {
  try {
    const { publicKey } = await getVapidKeys();
    return NextResponse.json({ publicKey }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch {
    return NextResponse.json({ error: 'Notifications are not available right now' }, { status: 503 });
  }
}
