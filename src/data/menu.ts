/** Prices and items exactly as in the Kerst & Nieuwjaar 2026-2027 folder. */
export type Unit =
  | 'pack' // fixed price per portion or pack (e.g. "6 stuks")
  | 'piece' // per stuk
  | 'litre' // per liter, ordered per half litre
  | 'halfLitre' // per ½ liter
  | 'person' // per persoon
  | 'kg' // weighed at pick-up
  | 'wholeBird' // sold whole, priced per kg on an approximate weight
  | 'stuffedTurkey'; // chosen by number of guests

export interface MenuItem {
  id: string;
  name: string;
  detail?: string;
  price: number;
  unit: Unit;
  step?: number;
  min?: number;
  max?: number;
  approxKg?: number;
  /** A turkey or rollade: ordered one by one, each with its own choice to have it roasted beforehand. */
  roastable?: boolean;
}

export interface MenuCategory {
  id: string;
  title: string;
  intro?: string;
  items: MenuItem[];
}

const kgCut = (id: string, name: string, price: number, min: number): MenuItem => ({ id, name, price, unit: 'kg', step: 0.1, min });

export const MENU: MenuCategory[] = [
  {
    id: 'hapjes', title: 'Hapjes', intro: 'Per schotel, klaar om op te warmen.',
    items: [
      { id: 'h1', name: 'Bladerdeeg met geitenkaas en peer', detail: '6 stuks', price: 27.2, unit: 'pack' },
      { id: 'h2', name: 'Bladerdeeg met geitenkaas en siroop', detail: '6 stuks', price: 26.45, unit: 'pack' },
      { id: 'h3', name: 'Bladerdeeghapjes vlees en vis', detail: '15 stuks', price: 24.5, unit: 'pack' },
      { id: 'h4', name: 'Bolognaisehapjes', detail: '30 stuks', price: 42.4, unit: 'pack' },
      { id: 'h5', name: 'Hartige mini-taartjes', detail: '11 stuks', price: 18.05, unit: 'pack' },
      { id: 'h6', name: 'Hartige oliebollen met truffel', detail: '8 stuks', price: 10.2, unit: 'pack' },
      { id: 'h7', name: 'Hartige wafeltjes', detail: '9 stuks', price: 16.65, unit: 'pack' },
      { id: 'h8', name: 'Keizerlijke coquilleschelp', price: 4.7, unit: 'piece' },
      { id: 'h9', name: 'Mini-kerstboompjes', detail: '12 stuks', price: 19.85, unit: 'pack' },
    ],
  },
  {
    id: 'amuse', title: 'Amuse-bouche',
    items: [
      { id: 'a1', name: 'Mini-burger met foie gras en vijgenkonfijt', price: 2.2, unit: 'piece' },
      { id: 'a2', name: 'Roquefort- en rozijnenbite', price: 2.75, unit: 'piece' },
      { id: 'a3', name: 'Sablé met foie gras en chocolade-mendiant', price: 3.35, unit: 'piece' },
    ],
  },
  {
    id: 'soep', title: 'Soepen', intro: 'Te bestellen per halve liter.',
    items: [
      { id: 's1', name: 'Consommé van bosduif', detail: 'met fijne groentjes', price: 13.5, unit: 'litre' },
      { id: 's2', name: 'Kippenroomsoep Belle Flamande', detail: 'van hoevekip', price: 15.4, unit: 'litre' },
      { id: 's3', name: 'Romige witloofsoep', detail: 'met grijze garnalen', price: 17.5, unit: 'litre' },
      { id: 's4', name: 'Tomatenroomsoep', detail: 'met balletjes', price: 6.5, unit: 'litre' },
    ],
  },
  {
    id: 'voor', title: 'Voorgerechten',
    items: [
      { id: 'v1', name: 'Artisanale garnaalkroketten', detail: '2 stuks', price: 14.85, unit: 'pack' },
      { id: 'v2', name: 'Artisanale kaaskroketten', detail: '2 stuks', price: 7.7, unit: 'pack' },
      { id: 'v3', name: 'Hertenkalfcarpaccio', detail: 'schoteltje', price: 17, unit: 'pack' },
      { id: 'v4', name: 'Vacherin Mont d’Or', detail: '450 g met kruiden, 30 minuten op 180 °C', price: 19.99, unit: 'piece' },
      { id: 'v5', name: 'Vitelloschoteltje', price: 18, unit: 'piece' },
    ],
  },
  {
    id: 'kalkoen', title: 'Kalkoen',
    intro: 'Gevuld met pistachenoten, champignons en een vleugje cognac, volgens ons recept van meer dan 100 jaar.',
    items: [
      { id: 'k1', name: 'Gevulde kalkoen', detail: 'kies het aantal gasten, wij kiezen de kalkoen', price: 32.95, unit: 'stuffedTurkey', roastable: true },
      { id: 'k2', name: 'Kalkoen', detail: 'van 3 tot 10 kg', price: 15.4, unit: 'kg', step: 0.5, min: 3, max: 10, roastable: true },
      { id: 'k3', name: 'Kalkoenrollade', detail: 'gevuld met kerstgehakt', price: 32.95, unit: 'kg', roastable: true },
      { id: 'k4', name: 'Kerstgehakt', price: 30.95, unit: 'kg' },
    ],
  },
  {
    id: 'hoofd', title: 'Hoofdgerechten', intro: 'Aardappelen en groenten bestelt u apart.',
    items: [
      { id: 'm1', name: 'Kalkoenrollade met kerstgehakt', detail: 'met druivensaus', price: 16.2, unit: 'person' },
      { id: 'm2', name: 'Parelhoen', detail: 'met fine-champagnesaus', price: 15.99, unit: 'person' },
      { id: 'm3', name: 'Vol-au-vent Belle Flamande', detail: 'met koekje', price: 12, unit: 'person' },
      { id: 'm4', name: 'Wildstoverij van hert', price: 12.99, unit: 'person' },
      { id: 'm5', name: 'Kinderschotel', detail: 'balletjes in tomatensaus met puree', price: 14, unit: 'pack' },
    ],
  },
  {
    id: 'saus', title: 'Sauzen', intro: 'Per halve liter.',
    items: [
      { id: 'z1', name: 'Béarnaisesaus', price: 6.58, unit: 'halfLitre' },
      { id: 'z2', name: 'Champignonsaus', price: 8.03, unit: 'halfLitre' },
      { id: 'z3', name: 'Druivensaus', price: 12.21, unit: 'halfLitre' },
      { id: 'z4', name: 'Fine-champagnesaus', price: 10.38, unit: 'halfLitre' },
      { id: 'z5', name: 'Grand-veneursaus', detail: 'met veenbessen', price: 10.38, unit: 'halfLitre' },
      { id: 'z6', name: 'Groenepepersaus', price: 6.55, unit: 'halfLitre' },
      { id: 'z7', name: 'Portoroomsaus', price: 10.38, unit: 'halfLitre' },
      { id: 'z8', name: 'Rozepepersaus', price: 7.08, unit: 'halfLitre' },
      { id: 'z9', name: 'Veenbessensaus', price: 11.25, unit: 'halfLitre' },
      { id: 'z10', name: 'Bereide veenbessen', price: 25.45, unit: 'kg' },
    ],
  },
  {
    id: 'bij', title: 'Bijgerechten', intro: 'Aardappelbereidingen per portie van 250 g.',
    items: [
      { id: 'b1', name: 'Aardappelgratin', price: 5.6, unit: 'pack' },
      { id: 'b2', name: 'Aardappelpuree', price: 2.6, unit: 'pack' },
      { id: 'b3', name: 'Broccolipuree', price: 2.8, unit: 'pack' },
      { id: 'b4', name: 'Aardappelkroketten', detail: '10 stuks, huisgemaakt', price: 5.6, unit: 'pack' },
      { id: 'b5', name: 'Knolselderpuree', price: 3.7, unit: 'pack' },
      { id: 'b6', name: 'Wortelpuree', price: 2.8, unit: 'pack' },
      { id: 'b7', name: 'Appel met veenbessen', price: 3.9, unit: 'piece' },
      { id: 'b8', name: 'Babypeertjes met veenbessen', price: 1.5, unit: 'piece' },
      { id: 'b9', name: 'Gekaramelliseerd witloof', price: 2.99, unit: 'piece' },
    ],
  },
  {
    id: 'gevogelte', title: 'Klein wild en gevogelte',
    items: [
      { id: 'w1', name: 'Barbarie-eend', detail: 'ongeveer 1,5 kg', price: 18.6, unit: 'wholeBird', approxKg: 1.5 },
      { id: 'w2', name: 'Bosduiffilets', price: 46.46, unit: 'kg' },
      { id: 'w3', name: 'Eendenfilet', price: 33.7, unit: 'kg' },
      { id: 'w4', name: 'Fazantfilet met vel', price: 40.2, unit: 'kg' },
      { id: 'w5', name: 'Fazanthaan', detail: 'ongeveer 1 kg', price: 20.8, unit: 'piece' },
      { id: 'w6', name: 'Hazenrugfilets', price: 64.7, unit: 'kg' },
      { id: 'w7', name: 'Kalkoenfilet', price: 23.1, unit: 'kg' },
      { id: 'w8', name: 'Kwarteleieren', detail: '18 stuks', price: 5.5, unit: 'pack' },
      { id: 'w9', name: 'Kwartels', price: 9.3, unit: 'piece' },
      { id: 'w10', name: 'Parelhoenfilet', price: 45.3, unit: 'kg' },
    ],
  },
  {
    id: 'wild', title: 'Groot wild',
    items: [
      { id: 'w11', name: 'Hertenkalfsfilet', detail: 'Europees', price: 72.3, unit: 'kg' },
      { id: 'w12', name: 'Everzwijnfilet', price: 36.95, unit: 'kg' },
      { id: 'w13', name: 'Everzwijnragout', price: 26.5, unit: 'kg' },
      { id: 'w14', name: 'Hertengoulash', price: 28.7, unit: 'kg' },
      { id: 'w15', name: 'Hertenracks', price: 76.25, unit: 'kg' },
      { id: 'w16', name: 'Reefilet', price: 77.3, unit: 'kg' },
      { id: 'w17', name: 'Reeragout', price: 31.4, unit: 'kg' },
    ],
  },
  {
    id: 'dry', title: 'Dry-aged', intro: 'Weken gerijpt in onze koelcel. U betaalt het gewogen gewicht bij het afhalen.',
    items: [
      kgCut('d1', 'Belgisch witblauw', 32.25, 0.3), kgCut('d2', 'Côte à l’os Belgisch witblauw', 42.24, 0.5),
      kgCut('d3', 'Blonde d’Aquitaine', 42.5, 0.3), kgCut('d4', 'Côte à l’os Blonde d’Aquitaine', 49.5, 0.5),
      kgCut('d5', 'Rubia', 98.95, 0.3), kgCut('d6', 'Côte à l’os Rubia', 108.95, 0.5),
      kgCut('d7', 'Simmentaler', 84.95, 0.3), kgCut('d8', 'Côte à l’os Simmentaler', 74.95, 0.5),
      kgCut('d9', 'Turina', 83.5, 0.3), kgCut('d10', 'Côte à l’os Turina', 93.5, 0.5),
      kgCut('d11', 'Txogitxu', 99.99, 0.3), kgCut('d12', 'Côte à l’os Txogitxu', 109.99, 0.5),
      kgCut('d13', 'Striploin A5 wagyu', 194.95, 0.2),
    ],
  },
  {
    id: 'dessert', title: 'Desserts', intro: 'Een longueur van 620 g is voor 5 à 6 personen.',
    items: [
      { id: 'e1', name: 'Longueur javanais', detail: '620 g', price: 39.65, unit: 'pack' },
      { id: 'e2', name: 'Longueur misérable', detail: '620 g', price: 39.65, unit: 'pack' },
      { id: 'e3', name: 'Raspberry Pleasure bûche', detail: '100 g', price: 10.6, unit: 'piece' },
      { id: 'e4', name: 'Royal Caramel bûche', detail: '60 g', price: 8.8, unit: 'piece' },
    ],
  },
];

/** Per kalkoen (folder: "Kalkoen vooraf laten garen") en per kalkoenrollade. */
export const PRECOOK_PRICE = 10;

export const ITEMS: Record<string, MenuItem & { categoryId: string }> = Object.fromEntries(
  MENU.flatMap((c) => c.items.map((i) => [i.id, { ...i, categoryId: c.id }])),
);

/** Folder: richtgewichten gevulde kalkoen, kg turkey and kg stuffing per number of guests. */
export const TURKEY_SIZES: Record<number, { turkeyKg: number; stuffingKg: number }> = {
  4: { turkeyKg: 2.5, stuffingKg: 0.4 }, 5: { turkeyKg: 3, stuffingKg: 0.5 }, 6: { turkeyKg: 3.5, stuffingKg: 0.6 },
  7: { turkeyKg: 4, stuffingKg: 0.7 }, 8: { turkeyKg: 4, stuffingKg: 0.8 }, 9: { turkeyKg: 4.5, stuffingKg: 0.9 },
  10: { turkeyKg: 4.5, stuffingKg: 1 }, 11: { turkeyKg: 5, stuffingKg: 1.1 }, 12: { turkeyKg: 5, stuffingKg: 1.2 },
};
