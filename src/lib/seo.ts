import { HOLIDAY_HOURS, REGULAR_HOURS, SHOP, WEEK } from '../data/shop';
import { ymd } from './hours';

/** What Google and other search engines read about the shop and the page (schema.org). */

export interface Crumb { name: string; path: string }

interface PageInfo {
  site: URL;
  path: string;
  title: string;
  description: string;
  image: string;
  logo: string;
  /** From the start page down to this page. */
  trail: Crumb[];
}

const DAYS = { Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday', Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday' };
const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** Holiday hours that differ from a normal week. Google reads 00:00 to 00:00 as closed. */
export function specialHours(today: Date) {
  return Object.entries(HOLIDAY_HOURS)
    .filter(([key, hours]) => {
      const regular = REGULAR_HOURS[new Date(`${key}T12:00`).getDay()];
      return key >= ymd(today) && String(hours) !== String(regular);
    })
    .map(([key, hours]) => ({
      '@type': 'OpeningHoursSpecification',
      validFrom: key,
      validThrough: key,
      opens: hours ? clock(hours[0]) : '00:00',
      closes: hours ? clock(hours[1]) : '00:00',
    }));
}

export function structuredData({ site, path, title, description, image, logo, trail }: PageInfo, today = new Date()) {
  const url = (to: string) => new URL(to, site).href;
  const shop = url('/#winkel');
  const special = specialHours(today);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Store',
        '@id': shop,
        name: `Slagerij ${SHOP.name}`,
        alternateName: 'Beenhouwerij-Traiteur Quetin',
        legalName: SHOP.legalName,
        description: `Slagerij, beenhouwerij en traiteur in het centrum van Hasselt, sinds ${SHOP.since}.`,
        url: url('/'),
        telephone: SHOP.phoneIntl,
        email: SHOP.email,
        vatID: SHOP.vat.replace(/[ .]/g, ''),
        foundingDate: String(SHOP.since),
        logo: url(logo),
        image: url(image),
        address: { '@type': 'PostalAddress', streetAddress: SHOP.address, postalCode: SHOP.postalCode, addressLocality: SHOP.town, addressRegion: 'Limburg', addressCountry: 'BE' },
        hasMap: SHOP.maps,
        openingHoursSpecification: WEEK.flatMap((d) => ('open' in d
          ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[d.schema], opens: d.open, closes: d.close }]
          : [])),
        ...(special.length > 0 && { specialOpeningHoursSpecification: special }),
        sameAs: [SHOP.facebook, SHOP.instagram],
      },
      { '@type': 'WebSite', '@id': url('/#website'), url: url('/'), name: `Slagerij ${SHOP.name}`, inLanguage: 'nl-BE', publisher: { '@id': shop } },
      {
        '@type': 'WebPage', '@id': url(path), url: url(path), name: title, description, inLanguage: 'nl-BE',
        isPartOf: { '@id': url('/#website') }, about: { '@id': shop }, primaryImageOfPage: url(image),
      },
      ...(trail.length > 1
        ? [{ '@type': 'BreadcrumbList', itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: url(c.path) })) }]
        : []),
    ],
  };
}
