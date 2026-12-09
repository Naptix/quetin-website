import { HOLIDAY_HOURS, REGULAR_HOURS } from '../data/shop';

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const hoursOn = (d: Date) => {
  const key = ymd(d);
  return key in HOLIDAY_HOURS ? HOLIDAY_HOURS[key] : REGULAR_HOURS[d.getDay()];
};

/** "Nu open tot 18 uur", "Morgen open vanaf 9 uur", ... */
export function openStatus(now: Date): string {
  const today = hoursOn(now);
  const t = now.getHours() + now.getMinutes() / 60;
  if (today && t >= today[0] && t < today[1]) return `Nu open tot ${today[1]} uur`;
  if (today && t < today[0]) return `Vandaag open vanaf ${today[0]} uur`;
  for (let i = 1; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const h = hoursOn(d);
    if (h) {
      const day = i === 1 ? 'Morgen' : d.toLocaleDateString('nl-BE', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase());
      return `${day} open vanaf ${h[0]} uur`;
    }
  }
  return 'Gesloten';
}

export function holidayRows() {
  return Object.entries(HOLIDAY_HOURS).map(([key, h]) => {
    const d = new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8));
    return { key, day: d.toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' }), hours: h ? `${h[0]} tot ${h[1]} uur` : 'Gesloten' };
  });
}
