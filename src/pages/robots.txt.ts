import type { APIRoute } from 'astro';
import { SITE_LIVE } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const body = SITE_LIVE
    ? `User-agent: *\nDisallow: /beheer/\nSitemap: ${new URL('sitemap-index.xml', site)}\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
