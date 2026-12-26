// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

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
  vite: {
    // Also readable in the browser, where the order form needs it.
    define: { __SITE_LIVE__: JSON.stringify(process.env.SITE_LIVE === 'true') },
    css: { modules: { localsConvention: 'camelCaseOnly' } },
  },
});
