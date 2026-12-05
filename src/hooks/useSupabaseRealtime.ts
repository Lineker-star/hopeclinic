'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * Load data with `fetcher`, then keep it in sync:
 *  - Supabase realtime (postgres_changes) when the DB is configured/reachable
 *  - refetch when the tab becomes visible again (cheap, works without realtime)
 * Never throws; the fetcher is expected to return fallback data on failure.
 */
export function useSupabaseRealtime<T>(
  table: string,
  fetcher: () => Promise<T>,
  initialData: T,
  filter?: string,
) {
  const [data, setData] = useState<T>(initialData);
  const [loading, setLoading] = useState(true);
  const fetcherRef = useRef(fetcher);
  useEffect(() => { fetcherRef.current = fetcher; }, [fetcher]);

  const refresh = useCallback(async () => {
    try {
      setData(await fetcherRef.current());
    } catch {
      /* keep previous data */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    // Pull-to-refresh / back online in the app
    window.addEventListener('hc-refresh', refresh);

    const supabase = createClient();
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (supabase) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const cfg: any = { event: '*', schema: 'public', table };
        if (filter) cfg.filter = filter;
        channel = supabase
          .channel(`rt_${table}_${filter ?? 'all'}_${Math.random().toString(36).slice(2, 8)}`)
          // Debounce bursts of changes (e.g. reorders) into one refetch
          .on('postgres_changes', cfg, () => { if (timer) clearTimeout(timer); timer = setTimeout(refresh, 250); })
          .subscribe();
      } catch {
        channel = null;
      }
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('hc-refresh', refresh);
      if (timer) clearTimeout(timer);
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [table, filter, refresh]);

  return { data, loading, refresh };
}
