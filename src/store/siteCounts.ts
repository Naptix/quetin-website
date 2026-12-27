import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { SITE_LIVE } from '../lib/site';

export interface SiteCounts {
  today: string;
  /** The first day with a count, or null when nobody has visited yet. */
  since: string | null;
  /** Visits in the period of the same length before this one. */
  previous: number;
  totals: { kind: 'pagina' | 'bron' | 'toestel' | 'uur'; value: string; count: number }[];
  days: { day: string; count: number }[];
}

/** Totals of the last `days` days. Keeps the previous figures on screen while a new period loads. */
export function useSiteCounts(db: SupabaseClient, days: number) {
  const [result, setResult] = useState<{ days: number; counts: SiteCounts | null } | null>(null);
  useEffect(() => {
    let current = true;
    void db.rpc('site_summary', { p_test: !SITE_LIVE, p_days: days }).then(({ data, error }) => {
      if (current) setResult((old) => ({ days, counts: error ? old?.counts ?? null : data as SiteCounts, ...(error && { days: -1 }) }));
    });
    return () => { current = false; };
  }, [db, days]);
  return { counts: result?.counts ?? null, failed: result?.days === -1, loading: result?.days !== days && result?.days !== -1 };
}
