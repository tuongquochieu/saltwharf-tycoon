// Clerks draw a flat day wage at nightfall, fat day or lean.
// The wage bill is the price of keeping a shutter up: an unstaffed stall
// sells nothing, so the ledger makes the trade-off explicit every night.

import { totalClerks } from './clerkShift.js';

export const WAGE_PER_CLERK = 6;

export function nightlyWages(state) {
  return totalClerks(state) * WAGE_PER_CLERK;
}
