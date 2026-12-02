// wages.js — every clerk on a counter draws the same day wage at nightfall,
// paid whether the day was fat or lean.

import { totalClerks } from './clerkShift.js';

export const WAGE_PER_CLERK = 6;

export function nightlyWages(state) {
  return totalClerks(state) * WAGE_PER_CLERK;
}
