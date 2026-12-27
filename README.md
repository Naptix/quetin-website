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
| `npm run db:start` / `db:stop` | Lokale testdatabase starten of stoppen (Docker nodig) |
| `npm run test:e2e:live` | Playwright tegen de lokale database: wie mag wat zien, een echte bestelling van klant tot overzicht |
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
tests/               Playwright-tests van de site
tests-live/          Playwright-tests van bestellingen en login, met database
supabase/            de database: tabellen, toegangsregels en instellingen voor lokaal testen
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
- zijn alle bestellingen testbestellingen: ze kunnen ook na de deadline en staan in de database onder het seizoen `test`, los van echte bestellingen;
- toont elke pagina bovenaan "Voorbeeldversie";
- vragen de `robots.txt`, de meta-tag en de header `X-Robots-Tag` zoekmachines om niets te indexeren.

Op de dag van de lancering:
1. Zet in Netlify onder *Site configuration > Environment variables* `SITE_LIVE` op `true`.
2. Haal het blok met `X-Robots-Tag` uit `netlify.toml`.
3. Sluit de testbestellingen af in de *SQL Editor* van Supabase:
   ```sql
   delete from public.orders where season = 'test';
   delete from public.pickup_days where season = 'test';
   ```

## Bestellingen en het overzicht voor de zaak

Bestellingen gaan naar een Supabase-database. Op `/beheer/` meldt de zaak zich aan en ziet dan alle bestellingen en de productielijst. De database zelf bewaakt de toegang (`supabase/migrations/`): een bezoeker kan enkel een bestelling plaatsen, en enkel accounts in de tabel `staff` kunnen bestellingen lezen of hun status wijzigen.

Zonder `PUBLIC_SUPABASE_URL` en `PUBLIC_SUPABASE_KEY` draait de site als proefversie met voorbeeldbestellingen in de browser.

### Toegang geven

Het Supabase-project `quetin-website` (Frankfurt) bestaat al en de site op Netlify is eraan gekoppeld via `netlify.toml`.

1. Zet in Supabase bij *Authentication* het zelf aanmaken van accounts uit en de minimale wachtwoordlengte op 10.
2. Maak bij *Authentication > Users* een gebruiker aan met het e-mailadres van de zaakvoerder en een tijdelijk wachtwoord. Geef die daarna toegang in de *SQL Editor*:
   ```sql
   insert into public.staff (user_id) select id from auth.users where email = 'ADRES VAN DE ZAAKVOERDER';
   ```
3. De zaakvoerder meldt zich aan op `/beheer/` en kiest via *Wachtwoord wijzigen* een eigen wachtwoord.

Iemand de toegang ontnemen: verwijder de gebruiker bij *Authentication > Users*. Wachtwoord vergeten: stel daar een nieuw tijdelijk wachtwoord in.

### Bestelnummers en kalkoenen

Een bestelnummer zegt waar en wanneer: `W24-1` is de eerste bestelling voor de winkel op 24/12, `A31-2` de tweede voor het afhaalpunt op 31/12. De nummering begint elk seizoen opnieuw.

Elke kalkoen of kalkoenrollade is een eigen lijn in de bestelling, met de keuze om die vooraf te laten garen ("afbakken" in het overzicht): `["k1", 8, true]` is een gevulde kalkoen voor 8 gasten die afgebakken moet worden.

De productielijst toont per categorie elk product met één rij per bestelling, van kleine naar grote hoeveelheid, en onderaan het totaal. Boven elke categorie staan de gekozen afhaaldagen. Op papier en in de pdf begint elke categorie op een nieuw blad. De kleuren staan in `src/lib/production.ts`.

### Elk seizoen

Pas `src/data/season.ts` en `src/data/shop.ts` aan, en voeg de afhaaldagen toe aan de database. Het seizoen moet gelijk zijn aan `folderYear`:

```sql
insert into public.pickup_days (season, day, deadline) values
  ('2027-2028', '24/12', '2027-12-14 23:59 Europe/Brussels'),
  ('2027-2028', '31/12', '2027-12-21 23:59 Europe/Brussels');
```

Bestellingen van een vorig seizoen wissen, zodat klantgegevens niet onnodig bewaard blijven:

```sql
delete from public.orders where season = '2026-2027';
```

Een gratis Supabase-project pauzeert na ongeveer een week zonder gebruik. Hervat het voor het seizoen begint in het Supabase-dashboard.

## Oude adressen

Alle adressen van de vorige WordPress-site sturen door naar de nieuwe pagina (`redirects` in `astro.config.mjs`), zodat Google en bladwijzers blijven werken.

## Nog te doen voor livegang

1. **Account voor de zaakvoerder.** Volg de stappen onder *Toegang geven*.
2. **E-mails.** Er gaat nog geen bevestiging naar de klant of melding naar bestelling@quetin.be. De klant ziet het bestelnummer op het scherm.
3. **Domein.** quetin.be laten wijzen naar de Netlify-site (toegang van de zaakvoerder nodig) en de stappen onder *Voorbeeldsite* volgen.
4. **Teksten laten nakijken door de zaak:**
   - de klantenquotes op Over ons komen van de vorige site (2016-2017): nog akkoord?
   - de algemene voorwaarden zijn overgenomen van de vorige site en gaan over een webshop met levering; het e-mailadres in artikel 12 stond als info@bbqbutler.be en is hier info@quetin.be;
   - de privacytekst is een nieuw concept, omdat de oude nog naar de wet van 1992, een oud adres en Google Analytics verwees.
5. **Webshop.** De link naar webshop.quetin.be blijft staan zolang die gebruikt wordt.
