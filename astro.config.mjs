// @ts-check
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
};

export default defineConfig({
  site: 'https://quetin.be',
  trailingSlash: 'ignore',
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/beheer') })],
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
  vite: {
    // Also readable in the browser, where the order form needs it.
    define: { __SITE_LIVE__: JSON.stringify(process.env.SITE_LIVE === 'true') },
    css: { modules: { localsConvention: 'camelCaseOnly' } },
  },
});
