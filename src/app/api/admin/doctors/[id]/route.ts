export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { getRow, updateRow, deleteRow, parseId } from '@/lib/admin/crud';

type Params = Promise<{ id: string }>;
export const GET    = async (_: NextRequest, { params }: { params: Params }) => getRow('doctors', await parseId(params), { is_active: true });
export const PUT    = async (req: NextRequest, { params }: { params: Params }) => updateRow('doctors', await parseId(params), await req.json());
export const DELETE = async (_: NextRequest, { params }: { params: Params }) => deleteRow('doctors', await parseId(params));
