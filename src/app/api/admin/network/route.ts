export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { listRows, insertRow } from '@/lib/admin/crud';

// Public: active rows only. Admin session: all rows.
export const GET  = () => listRows('hope_clinic_locations', { order: 'order_index', publicFilter: undefined });
export const POST = async (req: NextRequest) => insertRow('hope_clinic_locations', await req.json());
