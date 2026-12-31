import { ITEMS } from '../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../data/shop';
import { euro } from '../lib/format';
import { fullName, hasWeighed, inMenuOrder, isValidLine, isWeighed, linePrice, orderTotal, qtyLabel, sizeLabel, type Line } from '../lib/pricing';

/** An order as the database hands it over to be mailed (`claim_mail`). */
export interface MailOrder {
  code: string; season: string; day: PickupDay; location: LocationId; time: string;
  name: string; phone: string; email: string; note: string; lines: Line[];
  /** The customer already received an earlier version. */
  again: boolean;
}

export interface MailRow { quantity: string; name: string; extras: string[]; price: string }

/** The order in the words of the mail and the order slip, so both always say the same. */
export function describeOrder(o: MailOrder) {
  // Better no mail than a wrong one: the shop then sees that it failed.
  if (!o.lines.length || !o.lines.every(isValidLine)) throw new Error('Een gerecht in deze bestelling staat niet op de kaart.');
  const rows = inMenuOrder(o.lines).map((line): MailRow => {
    const [id, qty, precooked, note] = line;
    const item = ITEMS[id];
    return {
      quantity: qtyLabel(item, qty).replace(/ ×$/, ' st.'),
      name: fullName(item),
      extras: [
        // "met druivensaus"; a pack already has its size in the name, and what is weighed only has instructions here.
        ...(item.detail && !['pack', 'kg', 'stuffedTurkey'].includes(item.unit) ? [item.detail] : []),
        ...(item.unit === 'stuffedTurkey' ? [sizeLabel(line).replace(/^.*\((.*)\)$/, 'Ongeveer $1')] : []),
        ...(item.roastable ? [precooked ? 'Vooraf gegaard' : 'Niet vooraf gegaard'] : []),
        ...(note ? [`Opmerking: ${note}`] : []),
      ],
      price: `${isWeighed(item) ? '± ' : ''}${euro(linePrice(line))}`,
    };
  });
  const weighed = hasWeighed(o.lines);
  return {
    rows,
    weighed,
    total: `${weighed ? '± ' : ''}${euro(orderTotal(o.lines))}`,
    when: `${PICKUP_DAYS[o.day].label} om ${o.time}`,
    where: LOCATIONS[o.location].full,
    year: PICKUP_DAYS[o.day].deadline.getFullYear(),
    test: o.season === 'test',
  };
}

export const WEIGHED = 'Bij gerechten met ± hangt de prijs af van het gewicht. U betaalt wat wij bij het afhalen wegen.';
export const TEST = 'Dit is een test van de nieuwe website. De winkel maakt deze bestelling niet klaar.';
