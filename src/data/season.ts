import { SITE_LIVE } from '../lib/site';
import { PICKUP_DAYS, type PickupDay } from './shop';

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

/** Until launch every order is a test order: kept apart in the database and possible after the deadline. */
export const ORDER_SEASON = SITE_LIVE ? SEASON.folderYear : 'test';

export const dayClosed = (day: PickupDay, now = new Date()) => SITE_LIVE && PICKUP_DAYS[day].deadline < now;
