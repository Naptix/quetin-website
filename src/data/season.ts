import { PICKUP_DAYS } from './shop';

/**
 * The holiday season the site is selling for. Update once a year with the new folder.
 * `orderUntil` closes online ordering; `showUntil` hides the season band on the home page.
 */
export const SEASON = {
  title: 'Kerst en nieuwjaar 2026',
  folderYear: '2026-2027',
  orderUntil: PICKUP_DAYS['31/12'].deadline,
  showUntil: new Date(2027, 0, 2, 23, 59),
};

export const seasonOpen = (now = new Date()) => now <= SEASON.orderUntil;
