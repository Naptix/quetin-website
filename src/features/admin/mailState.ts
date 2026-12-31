import type { Order } from '../../store/orders';

const format = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
export const mailedAt = (at: string) => format.format(new Date(at)).replace(', ', ' om ');

/** Whether the customer got the confirmation, in a few words for the list. */
export function mailState({ mail, confirmation: c }: Order): { text: string; tone: 'sent' | 'waiting' | 'failed' | 'none' } {
  if (!mail) return { text: 'Geen e-mailadres', tone: 'none' };
  if (c?.state === 'mislukt') return { text: 'Mail niet vertrokken', tone: 'failed' };
  if (c?.state === 'wacht') return { text: 'Mail nog niet vertrokken', tone: 'waiting' };
  return c?.sentAt ? { text: `Gemaild op ${mailedAt(c.sentAt)}`, tone: 'sent' } : { text: 'Nog niet gemaild', tone: 'none' };
}
