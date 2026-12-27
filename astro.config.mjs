// @ts-check
import { writeFile } from 'node:fs/promises';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { createHash } from 'node:crypto';
import { loadEnv } from 'vite';

const { PUBLIC_SUPABASE_URL = '' } = loadEnv('production', process.cwd(), 'PUBLIC_');
/** The one inline script Astro does not hash itself (BaseLayout.astro). */
const JS_FLAG = "document.documentElement.classList.add('js');";

/** Old WordPress addresses keep working: search engines and bookmarks land on the new page. */
const redirects = {
  '/vleessoorten': '/ons-vlees/',
  '/rundsvlees': '/ons-vlees/rundsvlees/',
  '/varkensvlees': '/ons-vlees/varkensvlees/',
  '/kalfsvlees': '/ons-vlees/kalfsvlees/',
  '/lamsvlees': '/ons-vlees/lamsvlees/',
  '/kip': '/ons-vlees/kip-en-gevogelte/',
  '/wild': '/ons-vlees/wild/',
  '/gluten-lactosevrij-gehakt': '/ons-vlees/gluten-en-lactosevrij-gehakt/',
  '/de_slagers': '/over-ons/',
  '/de-winkel': '/over-ons/#de-winkel',
  '/bereikbaarheid': '/contact/',
  '/promos': '/feestdagen/',
  '/kerst-nieuwjaar-2026-2027': '/feestdagen/',
  '/opwarmingsgids': '/feestdagen/opwarmingsgids/',
  '/dry-aged-beef-folder': '/dry-aged-beef/',
  '/algemene_voorwaarden': '/privacy/',
  '/dagschotels_belegde_broodjes': '/#aanbod',
  '/nieuws': '/',
  '/2017/03/02/hoe-een-dry-aged-steak-bakken': '/dry-aged-beef/#bakken',
  '/2018/10/29/steak-grillen-of-bakken': '/dry-aged-beef/#bakken',
  '/2017/11/02/gluten-intolerantie': '/ons-vlees/gluten-en-lactosevrij-gehakt/',
  '/2017/11/02/is-lactose-intolerantie': '/ons-vlees/gluten-en-lactosevrij-gehakt/',
  '/2018/11/12/onze-winkel': '/over-ons/#de-winkel',
};

/**
 * Real 301 redirects for Netlify: Google passes the ranking of the old page on to the new one right away.
 * The "!" goes before the redirect pages that Astro makes, which stay as a fallback on other hosts.
 */
const netlifyRedirects = {
  name: 'netlify-redirects',
  hooks: {
    /** @param {{ dir: URL }} options */
    'astro:build:done': ({ dir }) =>
      writeFile(new URL('_redirects', dir), Object.entries(redirects).map(([from, to]) => `${from} ${to} 301!\n`).join('')),
  },
};

export default defineConfig({
  site: 'https://quetin.be',
  trailingSlash: 'ignore',
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/beheer') }), netlifyRedirects],
  redirects,
  // The browser only runs our own scripts and only talks to our own database, whatever ends up in a page.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        `connect-src 'self' ${PUBLIC_SUPABASE_URL}`,
        'frame-src https://www.google.com',
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: { hashes: [`sha256-${createHash('sha256').update(JS_FLAG).digest('base64')}`] },
      // Style attributes (animation delays, photo positions) stay allowed.
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
  // The styles travel inside the page: nothing to wait for before the first paint.
  build: { inlineStylesheets: 'always' },
  // No prefetch: visits are counted on the server, and pages fetched ahead would count without being seen.
  prefetch: false,
  vite: {
    // Also readable in the browser, where the order form needs it.
    define: { __SITE_LIVE__: JSON.stringify(process.env.SITE_LIVE === 'true') },
    css: { modules: { localsConvention: 'camelCaseOnly' } },
  },
});
