import { PAGES } from '../data/pages.ts';

/** What is counted about one page view. Nothing in it says who the visitor is. */
export interface Visit { path: string; device: string; source: string; starts: boolean }

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|scan|facebookexternalhit|whatsapp/i;

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)(bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|qwant\.com|startpage\.com)$/, 'Andere zoekmachine'],
  [/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|copilot\.microsoft\.com)$/, 'AI-assistent'],
  [/^webshop\.quetin\.be$/, 'Webshop Quetin'],
];

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Reads a page view from the headers every browser sends to load a page. Returns null when it is not a person
 * opening one of our pages. A view that does not come from another page of the site starts a new visit.
 */
export function readVisit(url: string, headers: Headers): Visit | null {
  const { pathname, hostname } = new URL(url);
  const agent = headers.get('user-agent') ?? '';
  if (!Object.hasOwn(PAGES, pathname) || !agent || BOTS.test(agent)) return null;
  if ((headers.get('sec-fetch-dest') ?? 'document') !== 'document' || (headers.get('sec-purpose') ?? headers.get('purpose') ?? '').includes('prefetch')) return null;

  const from = hostOf(headers.get('referer') ?? '');
  return {
    path: pathname,
    device: /ipad|tablet|android(?!.*mobile)/i.test(agent) ? 'Tablet' : /mobi|iphone/i.test(agent) ? 'Gsm' : 'Computer',
    source: from ? SOURCES.find(([host]) => host.test(from))?.[1] ?? 'Andere website' : 'Rechtstreeks of onbekend',
    starts: from !== hostname,
  };
}
