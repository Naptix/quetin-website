import { ITEMS, PRECOOK_PRICE } from '../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../data/shop';
import { euro } from '../lib/format';
import { fullName, hasWeighed, inMenuOrder, isValidLine, qtyLabel, sizeLabel, unitLabel, type Line } from '../lib/pricing';

/** An order as the database hands it over to be mailed (`claim_mail`). */
export interface MailOrder {
  code: string; season: string; day: PickupDay; location: LocationId; time: string;
  name: string; phone: string; email: string; note: string; lines: Line[];
  /** The customer already received an earlier version. */
  again: boolean;
  /** What the shop wants to add, when it sends the mail itself. */
  message?: string;
}

export interface MailRow { quantity: string; name: string; extras: string[]; price: string; per: string }

/**
 * The order in the words of the mail and the order slip, so both always say the same.
 * Prices per unit and never a total, also not per dish: customers would bring that exact amount, while the scales decide at pick-up.
 */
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
        ...(item.roastable ? [precooked ? `Vooraf gegaard (+ ${euro(PRECOOK_PRICE)})` : 'Niet vooraf gegaard'] : []),
        ...(note ? [`Opmerking: ${note}`] : []),
      ],
      price: euro(item.price),
      per: unitLabel[item.unit],
    };
  });
  return {
    rows,
    payment: hasWeighed(o.lines)
      ? 'Sommige gerechten verkopen wij per gewicht. Het juiste bedrag kennen wij daarom pas bij het afhalen.'
      : 'U betaalt bij het afhalen.',
    when: `${PICKUP_DAYS[o.day].label} om ${o.time}`,
    where: LOCATIONS[o.location].full,
    year: PICKUP_DAYS[o.day].deadline.getFullYear(),
    test: o.season === 'test',
  };
}

export const TEST = 'Dit is een test van de nieuwe website. De winkel maakt deze bestelling niet klaar.';
