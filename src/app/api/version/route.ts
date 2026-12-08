export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { BUILD_ID } from '@/lib/build';

/** The deployed build. Open apps compare it with their own to reload after an update. */
export function GET() {
  return NextResponse.json({ build: BUILD_ID }, { headers: { 'Cache-Control': 'no-store' } });
}
