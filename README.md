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

- **Astro 7**: statische pagina's, snel en goed voor zoekmachines. Foto's worden automatisch verkleind naar AVIF, met WebP voor oudere browsers.
- **React 19 + Radix UI** enkel waar interactie nodig is: de feestbestelling en het overzicht voor de zaak (islands).
- **TypeScript strict**, **CSS Modules** in de React-delen en gewone scoped CSS in de Astro-pagina's.
- Lettertypes zelf gehost via Fontsource (geen verzoeken naar Google).
- Ontwerp: crème papier met bordeaux (vlees), donkergroen (kruiden) en zachte tinten daarvan, Libre Caslon en Libre Franklin. Alle kleuren, maten en lettertypes staan in `src/styles/tokens.css`.
- Beweging: `src/styles/motion.css` en `src/scripts/motion.ts`. Zet `data-reveal`, `data-reveal="image"` of `data-stagger` op een element om het te laten binnenkomen bij het scrollen, `data-count` op een getal dat moet oplopen, en `frame drift` rond een foto die mee moet schuiven. Links naar een plek op dezelfde pagina scrollen vanzelf vloeiend (`src/lib/glide.ts`). Wie op zijn toestel "minder beweging" aanzet, krijgt alles stil.

## Structuur

```
src/
  assets/            foto's, tekeningen en labels (van de vorige site), en vrije sfeerfoto's in stock/
  components/        header, footer, openingsuren, blokken die op meerdere pagina's terugkomen
  content/vlees/     één Markdown-bestand per vleessoort (tekst, herkomst, stukken)
  data/              winkelgegevens, menu en prijzen van de folder, feestseizoen, opwarmingsgids, geschiedenis
  features/order/    de feestbestelling (React)
  features/admin/    het beheer voor de zaak: bestellingen, productielijst en profielen (React)
  layouts/           paginasjabloon met SEO (meta, Open Graph)
  lib/               prijsberekening, openingsuren, opslag, bedrijfsgegevens voor zoekmachines (seo.ts)
  pages/             één bestand per pagina; de URL volgt de bestandsnaam
  store/             winkelmandje en bestellingen
tests/               Playwright-tests van de site
tests-live/          Playwright-tests van bestellingen en login, met database
supabase/            de database: tabellen, toegangsregels, de functie voor profielen en instellingen voor lokaal testen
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

Bestellingen gaan naar een Supabase-database. Op `/beheer/` meldt de zaak zich aan en ziet dan alle bestellingen en de productielijst. De database zelf bewaakt de toegang (`supabase/migrations/`): een bezoeker kan enkel een bestelling plaatsen, en enkel accounts in de tabel `staff` kunnen bestellingen lezen en aanpassen.

`/beheer/` is een apart onderdeel met een eigen, sobere opmaak (`src/layouts/AdminLayout.astro`), zonder de kop en voet van de website. Een `baas` kan alles. Een `medewerker` kan bestellingen bekijken, toevoegen en aanpassen, maar niet verwijderen, en beheert enkel het eigen profiel. Wie van de zaak zelf een bestelling toevoegt, kan dat ook na de deadline; ze is meteen bevestigd.

Zonder `PUBLIC_SUPABASE_URL` en `PUBLIC_SUPABASE_KEY` draait de site als proefversie met voorbeeldbestellingen in de browser.

### Toegang geven

Het Supabase-project `quetin-website` (Frankfurt) bestaat al en de site op Netlify is eraan gekoppeld via `netlify.toml`.

1. Zet in Supabase bij *Authentication* het zelf aanmaken van accounts uit en de minimale wachtwoordlengte op 10.
2. Enkel voor de allereerste baas: maak bij *Authentication > Users* een gebruiker aan en geef die toegang in de *SQL Editor*:
   ```sql
   insert into public.staff (user_id, name, role) select id, 'NAAM', 'baas' from auth.users where email = 'ADRES';
   ```

Verder gaat alles op `/beheer/` zelf. Een baas voegt bij *Profielen* mensen toe met een tijdelijk wachtwoord, geeft iemand een nieuw wachtwoord of neemt de toegang weg. Iedereen past bij *Mijn profiel* de eigen foto, naam, het e-mailadres en het wachtwoord aan. Is een baas het eigen wachtwoord kwijt en is er geen andere baas, stel dan een nieuw in bij *Authentication > Users*.

Profielen beheren kan enkel met de geheime sleutel van de database. Dat gebeurt daarom in de Edge Function `accounts` (`supabase/functions/accounts/`), die bij elke vraag nakijkt wie er belt. Zet een aangepaste versie online met `npx supabase functions deploy accounts`.

### Bestelnummers en kalkoenen

Een bestelnummer zegt waar en wanneer: `W24-1` is de eerste bestelling voor de winkel op 24/12, `A31-2` de tweede voor het afhaalpunt op 31/12. De nummering begint elk seizoen opnieuw. Verhuist een bestelling naar een andere dag of plaats, dan krijgt ze een nieuw nummer. Een nummer wordt nooit opnieuw uitgedeeld.

Elke kalkoen of kalkoenrollade is een eigen lijn in de bestelling, met de keuze om die vooraf te laten garen ("afbakken" in het overzicht): `["k1", 8, true]` is een gevulde kalkoen voor 8 gasten die afgebakken moet worden.

Een opmerking bij één gerecht staat als vierde deel in de lijn: `["k1", 8, true, "niet ontbeend"]`, of met `null` als derde deel bij gerechten die niet afgebakken worden. Ze komt op de productielijst net onder de rij van dat gerecht. Een algemene opmerking bij de bestelling krijgt in het overzicht het label "Opmerking te verdelen", tot de zaak ze bij *Opmerkingen* aan een gerecht hangt of zo bewaart.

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

## Zoekmachines en snelheid

- **Titel en omschrijving**: elke pagina geeft ze mee aan `BaseLayout`. Hou de titel onder 65 tekens (met de naam van de zaak erbij) en de omschrijving rond 150. `crumb` en `parent` bepalen het pad in de zoekresultaten. `tests/seo.spec.ts` kijkt dit na.
- **Gegevens voor Google** (`src/lib/seo.ts`): adres, telefoon, openingsuren en afwijkende feesturen komen uit `src/data/shop.ts`. Pas je de uren daar aan, dan volgt de rest bij de volgende build.
- **Foto's**: gebruik `src/components/Photo.astro`. Geef bij `sizes` de breedte die de foto echt inneemt, en `priority` enkel aan de foto bovenaan de pagina.
- **Bij de lancering**: meld quetin.be aan in Google Search Console, dien daar `sitemap-index.xml` in en kijk na of het Google-bedrijfsprofiel dezelfde naam, uren en link toont.

## Oude adressen

De adressen van de vorige WordPress-site met een nieuwe tegenhanger sturen door (`redirects` in `astro.config.mjs`), zodat Google en bladwijzers blijven werken. De build schrijft ze ook als echte 301-doorverwijzingen voor Netlify in `dist/_redirects`. Kortingsbonnen, stempelkaart, paas- en valentijnsmenu hebben geen nieuwe pagina en geven de 404-pagina.

## Nog te doen voor livegang

1. **Account voor de zaakvoerder.** Voeg het toe op `/beheer/` bij *Profielen*, als baas.
2. **E-mails.** Er gaat nog geen bevestiging naar de klant of melding naar bestelling@quetin.be. De klant ziet het bestelnummer op het scherm.
3. **Domein.** quetin.be laten wijzen naar de Netlify-site (toegang van de zaakvoerder nodig) en de stappen onder *Voorbeeldsite* volgen.
4. **Teksten laten nakijken door de zaak:**
   - de klantenquotes op Over ons komen van de vorige site (2016-2017): nog akkoord?
   - de algemene voorwaarden zijn overgenomen van de vorige site en gaan over een webshop met levering; het e-mailadres in artikel 12 stond als info@bbqbutler.be en is hier info@quetin.be;
   - de privacytekst is een nieuw concept, omdat de oude nog naar de wet van 1992, een oud adres en Google Analytics verwees.
5. **Webshop.** De link naar webshop.quetin.be blijft staan zolang die gebruikt wordt.
