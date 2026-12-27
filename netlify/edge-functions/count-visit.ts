import { readVisit } from '../../src/lib/visit.ts';

// The same public values as in netlify.toml, which an edge function cannot read (src/lib/visit.test.ts keeps them equal).
export const DATABASE_URL = 'https://wfacvbiktkvpfngzzlqj.supabase.co';
export const DATABASE_KEY = 'sb_publishable_GSmUz0orgz1ufWiTb2AaIQ_FCG9qk98';

const LIVE_HOSTS = ['quetin.be', 'www.quetin.be'];

/**
 * Counts page views on the server while the page is on its way. Nothing runs or is stored in the visitor's browser,
 * and only totals per day reach the database. Returns nothing, so Netlify serves the page exactly as without this function.
 */
export default function countVisit(request: Request, context: { waitUntil: (work: Promise<unknown>) => void }) {
  const visit = readVisit(request.url, request.headers);
  if (!visit) return;
  context.waitUntil(
    fetch(`${DATABASE_URL}/rest/v1/rpc/count_visit`, {
      method: 'POST',
      headers: { apikey: DATABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_test: !LIVE_HOSTS.includes(new URL(request.url).hostname),
        p_path: visit.path, p_device: visit.device, p_source: visit.source, p_starts: visit.starts,
      }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {}),
  );
}

export const config = { path: '/*', excludedPath: ['/_astro/*', '/beheer/*', '/*.*'], method: 'GET', onError: 'bypass' };
