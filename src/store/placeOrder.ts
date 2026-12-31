import { ORDER_SEASON } from '../data/season';
import { pushMail } from '../lib/mail';
import type { NewOrder } from './orders';

interface Backend { url: string; key: string }

const FAILED = 'Uw bestelling is niet verzonden. Controleer uw verbinding en probeer het opnieuw, of bel ons op 011 22 32 92.';
const CLOSED = 'Voor deze afhaaldag kunt u niet meer online bestellen. Bel ons gerust op 011 22 32 92.';
const TOO_MANY = 'Er kwamen net veel bestellingen vanaf uw internetverbinding. Probeer het over een uur opnieuw, of bel ons op 011 22 32 92.';

/**
 * Sends an order to the shop and returns its number. A plain request, so customers do not download
 * the database client. `id` stays the same when a customer retries, so an order never arrives twice.
 */
export async function placeOrder({ url, key }: Backend, id: string, o: NewOrder): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${url}/rest/v1/rpc/place_order`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_id: id, p_season: ORDER_SEASON, p_day: o.date, p_location: o.loc, p_time: o.time,
        p_name: o.name, p_phone: o.tel, p_email: o.mail, p_note: o.note, p_lines: o.lines,
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error(FAILED);
  }
  if (!res.ok) {
    const problem = await res.json().catch(() => null) as { message?: string } | null;
    throw new Error(problem?.message === 'order_closed' ? CLOSED : problem?.message === 'too_many_orders' ? TOO_MANY : FAILED);
  }
  const code = String(await res.json());
  if (o.mail) void pushMail(id);
  return code;
}
