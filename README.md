# Slagerij Quetin, website

De nieuwe website van Beenhouwerij-Traiteur Quetin in Hasselt (quetin.be): de winkel, het vlees, dry-aged beef, de geschiedenis, contact en de online feestbestelling.

## Snel starten

```bash
npm install
npm run dev        # http://localhost:4321
```

| Commando | Wat het doet |
| --- | --- |
| `npm run dev` | Ontwikkelserver met live herladen |
| `npm run build` | Typecheck (`astro check`) en statische build in `dist/` |
| `npm run preview` | De build lokaal bekijken |
| `npm run lint` | ESLint (TypeScript, React hooks, Astro) |
| `npm test` | Unittests met Vitest (prijsberekening) |
| `npm run test:e2e` | Playwright: elke pagina op desktop en gsm, toegankelijkheid (axe), geen horizontale scroll, een volledige proefbestelling |
| `npm run verify` | Lint, typecheck, unittests en build na elkaar |

GitHub Actions draait dezelfde controles bij elke push (`.github/workflows/ci.yml`).

## Stack

- **Astro 7**: statische pagina's, snel en goed voor zoekmachines. Afbeeldingen worden automatisch verkleind naar WebP.
- **React 19 + Radix UI** enkel waar interactie nodig is: de feestbestelling en het overzicht voor de zaak (islands).
- **TypeScript strict**, **CSS Modules** in de React-delen en gewone scoped CSS in de Astro-pagina's.
- Lettertypes zelf gehost via Fontsource (geen verzoeken naar Google).
- Ontwerp: crème papier, zwarte inkt en gouden haarlijnen, Libre Caslon en Libre Franklin. Alle kleuren, maten en lettertypes staan in `src/styles/tokens.css`.

## Structuur

```
src/
  assets/            foto's, tekeningen en labels (van de vorige site)
  components/        header, footer, openingsuren, blokken die op meerdere pagina's terugkomen
  content/vlees/     één Markdown-bestand per vleessoort (tekst, herkomst, stukken)
  data/              winkelgegevens, menu en prijzen van de folder, feestseizoen, opwarmingsgids, geschiedenis
  features/order/    de feestbestelling (React)
  features/admin/    overzicht voor de zaak: bestellingen en productielijst (React)
  layouts/           paginasjabloon met SEO (meta, Open Graph, schema.org)
  lib/               prijsberekening, openingsuren, opslag
  pages/             één bestand per pagina; de URL volgt de bestandsnaam
  store/             winkelmandje en bestellingen
tests/               Playwright-tests
```

## Inhoud aanpassen

- **Openingsuren, adres, telefoon**: `src/data/shop.ts`.
- **Uren tijdens de feestdagen**: `HOLIDAY_HOURS` in `src/data/shop.ts`.
- **Nieuwe feestfolder**: menu en prijzen in `src/data/menu.ts`, afhaaldagen en deadlines in `PICKUP_DAYS` (`src/data/shop.ts`), en de seizoensdata in `src/data/season.ts`.
- **Tekst over een vleessoort**: het Markdown-bestand in `src/content/vlees/`.
- **Opwarmingsgids**: `src/data/reheat.ts`.

## Voorbeeldsite (Netlify)

`netlify.toml` bevat de instellingen. Netlify bouwt de site opnieuw bij elke push naar `main`, dus elke aanpassing staat binnen een paar minuten online.

Zolang `SITE_LIVE` niet op `true` staat:
- toont elke pagina bovenaan "Voorbeeldversie";
- vragen de `robots.txt`, de meta-tag en de header `X-Robots-Tag` zoekmachines om niets te indexeren.

Op de dag van de lancering:
1. Zet in Netlify onder *Site configuration > Environment variables* `SITE_LIVE` op `true`.
2. Haal het blok met `X-Robots-Tag` uit `netlify.toml`.

## Oude adressen

Alle adressen van de vorige WordPress-site sturen door naar de nieuwe pagina (`redirects` in `astro.config.mjs`), zodat Google en bladwijzers blijven werken.

## Nog te doen voor livegang

1. **Bestellingen opslaan in een database.** Nu blijven proefbestellingen in de browser (`localStorage`). Plan: Supabase, met een bevestigingsmail naar de klant en een melding naar bestelling@quetin.be. `useOrders` in `src/store/orders.ts` is de enige plek die moet veranderen.
2. **Login voor `/beheer/`.** Het overzicht voor de zaak mag pas online met een login (Supabase Auth). Tot dan staat het op `noindex` en in `robots.txt`.
3. **Domein.** quetin.be laten wijzen naar de Netlify-site (toegang van de zaakvoerder nodig) en de stappen onder *Voorbeeldsite* volgen.
4. **Teksten laten nakijken door de zaak:**
   - de klantenquotes op Over ons komen van de vorige site (2016-2017): nog akkoord?
   - de algemene voorwaarden zijn overgenomen van de vorige site en gaan over een webshop met levering; het e-mailadres in artikel 12 stond als info@bbqbutler.be en is hier info@quetin.be;
   - de privacytekst is een nieuw concept, omdat de oude nog naar de wet van 1992, een oud adres en Google Analytics verwees.
5. **Webshop.** De link naar webshop.quetin.be blijft staan zolang die gebruikt wordt.
