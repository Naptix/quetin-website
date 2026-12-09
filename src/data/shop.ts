export type LocationId = 'M' | 'S';
export type PickupDay = '24/12' | '31/12';

export const SHOP = {
  name: 'Quetin',
  legalName: 'Quetin nv',
  since: 1923,
  address: 'Maastrichterstraat 14',
  postalCode: '3500',
  town: 'Hasselt',
  city: '3500 Hasselt',
  phone: '011 22 32 92',
  phoneIntl: '+32 11 22 32 92',
  phoneHref: 'tel:+3211223292',
  email: 'info@quetin.be',
  orderEmail: 'bestelling@quetin.be',
  vat: 'BE 0423.736.481',
  bank: 'Belfius BE96 0682 1716 1405',
  webshop: 'https://webshop.quetin.be/',
  facebook: 'https://www.facebook.com/slagerijquetin/',
  instagram: 'https://www.instagram.com/quetinslagerij/',
  maps: 'https://www.google.com/maps/search/?api=1&query=Slagerij+Quetin+Maastrichterstraat+14+Hasselt',
  mapsEmbed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2514.70253357081!2d5.336571651833184!3d50.92921946053081!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47c1218173d24547%3A0x9232d35ff380a88e!2sQuetin!5e0!3m2!1snl!2sbe!4v1646395930193!5m2!1snl!2sbe',
};

/** Regular opening hours as people read them, Monday first. */
export const WEEK = [
  { day: 'Maandag', hours: '9 tot 18 uur', schema: 'Mo', open: '09:00', close: '18:00' },
  { day: 'Dinsdag', hours: '9 tot 18 uur', schema: 'Tu', open: '09:00', close: '18:00' },
  { day: 'Woensdag', hours: '9 tot 18 uur', schema: 'We', open: '09:00', close: '18:00' },
  { day: 'Donderdag', hours: 'Gesloten', schema: 'Th' },
  { day: 'Vrijdag', hours: '8 tot 18 uur', schema: 'Fr', open: '08:00', close: '18:00' },
  { day: 'Zaterdag', hours: '8 tot 18 uur', schema: 'Sa', open: '08:00', close: '18:00' },
  { day: 'Zondag', hours: 'Gesloten', schema: 'Su' },
] as const;

/** Streets with shop-and-run parking near the shop (source: current quetin.be). */
export const PARKING_STREETS = [
  'Minderbroederstraat', 'Zuivelmarkt', 'Maastrichterstraat', 'Guido Gezellestraat', 'Capucienenstraat',
  'Kleine Capucienenstraat', 'Havermarkt', 'Maagdendries', 'Onze-Lieve-Vrouwstraat',
];

export const LOCATIONS: Record<LocationId, { label: string; full: string; hours: string; slots: string[] }> = {
  M: {
    label: 'De winkel', full: 'Winkel, Maastrichterstraat 14', hours: '9 tot 15 uur',
    slots: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30'],
  },
  S: { label: 'Afhaalpunt', full: 'Afhaalpunt, Singelbeekstraat 71', hours: '11 tot 13 uur', slots: ['11:00', '11:30', '12:00', '12:30'] },
};

export const PICKUP_DAYS: Record<PickupDay, { label: string; occasion: string; deadline: Date; deadlineLabel: string }> = {
  '24/12': { label: 'donderdag 24 december', occasion: 'Kerstavond', deadline: new Date(2026, 11, 14, 23, 59), deadlineLabel: 'maandag 14 december' },
  '31/12': { label: 'donderdag 31 december', occasion: 'Oudejaar', deadline: new Date(2026, 11, 21, 23, 59), deadlineLabel: 'maandag 21 december' },
};

/** Regular hours by weekday (0 = Sunday). */
export const REGULAR_HOURS: ([number, number] | null)[] = [null, [9, 18], [9, 18], [9, 18], null, [8, 18], [8, 18]];

/** Holiday hours from the folder. */
export const HOLIDAY_HOURS: Record<string, [number, number] | null> = {
  '2026-12-21': [9, 18], '2026-12-22': [9, 18], '2026-12-23': [9, 18], '2026-12-24': [9, 15], '2026-12-25': null, '2026-12-26': [11, 18],
  '2026-12-28': [9, 18], '2026-12-29': [9, 18], '2026-12-30': [9, 18], '2026-12-31': [9, 15], '2027-01-01': null, '2027-01-02': [11, 18],
};
