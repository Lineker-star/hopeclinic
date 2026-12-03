'use client';
import { useCallback } from 'react';
import { useSupabaseRealtime } from './useSupabaseRealtime';
import { fetchList } from '@/lib/public-api';

/**
 * List data for a table, read through the site's API (service role, RLS-safe),
 * filtered/sorted client-side, with automatic fallback to built-in content and
 * realtime refresh when admins change something.
 */
export function useSupabaseData<T>(
  table: string,
  options: {
    filter?: Record<string, unknown>;
    orderBy?: string;
    orderAsc?: boolean;
    fallback: T[];
    realtimeTable?: string;
  },
) {
  const { filter = {}, orderBy = 'order_index', orderAsc = true, fallback, realtimeTable } = options;
  const filterKey = JSON.stringify(filter);

  const fetcher = useCallback(async () => {
    const rows = await fetchList<Record<string, unknown>>(table);
    if (!rows) return fallback;
    const f = JSON.parse(filterKey) as Record<string, unknown>;
    const out = rows
      .filter(r => Object.entries(f).every(([k, v]) => r[k] === v || (r[k] === undefined && v === true)))
      .sort((a, b) => {
        const av = a[orderBy] as string | number | null | undefined;
        const bv = b[orderBy] as string | number | null | undefined;
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av < bv ? -1 : av > bv ? 1 : 0) * (orderAsc ? 1 : -1);
      });
    return out.length ? (out as T[]) : fallback;
  // fallback is static per component
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, filterKey, orderBy, orderAsc]);

  const { data, loading, refresh } = useSupabaseRealtime<T[]>(realtimeTable ?? `__none_${table}`, fetcher, fallback);
  return { data, loading, refetch: refresh };
}
