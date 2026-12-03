export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { listRows, insertRow } from '@/lib/admin/crud';

// Public: active rows only. Admin session: all rows.
export const GET  = () => listRows('departments', { order: 'order_index', publicFilter: { is_active: true } });
export const POST = async (req: NextRequest) => insertRow('departments', await req.json());
