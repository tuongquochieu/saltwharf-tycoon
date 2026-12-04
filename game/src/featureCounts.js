// The pier's systems inventory, counted from the owning modules.

import { STALL_ORDER, GOODS, stallType } from './stallCatalog.js';
import { SEGMENTS } from './customerWalk.js';
import { UPGRADE_ORDER } from './upgrades.js';
import { WEATHERS } from './weatherDemand.js';
import { LAST_DAY, GOAL_MONEY } from './pierSlots.js';
import { maxClerks } from './clerkShift.js';
import { WAGE_PER_CLERK } from './wages.js';

export const FORECAST_DAYS_SHOWN = 5;

// One row per system: true count, and where it lives.
export const FEATURE_LEDGER = {
  stalls: { system: 'Stall types', count: STALL_ORDER.length, via: 'stallCatalog STALL_ORDER' },
  goods: { system: 'Goods sold', count: GOODS.length, via: 'stallCatalog GOODS' },
  weathers: { system: 'Weather states', count: WEATHERS.length, via: 'weatherDemand WEATHERS' },
  forecastDays: { system: 'Forecast days shown', count: FORECAST_DAYS_SHOWN, via: 'weatherDemand forecastStrip' },
  crowdSegments: { system: 'Crowd segments', count: SEGMENTS.length, via: 'customerWalk SEGMENTS' },
  upgrades: { system: 'Pier upgrades', count: UPGRADE_ORDER.length, via: 'upgrades UPGRADE_ORDER' },
  spoilingGoods: { system: 'Spoiling goods', count: STALL_ORDER.filter((id) => stallType(id).spoils).length, via: 'spoilage spoilOvernight' },
  maxClerksPerStall: { system: 'Max clerks per stall', count: maxClerks({ secondClerk: true }), via: 'clerkShift maxClerks' },
  wagePerClerk: { system: 'Clerk wage $/day', count: WAGE_PER_CLERK, via: 'wages WAGE_PER_CLERK' },
  leaseDays: { system: 'Run length (days)', count: LAST_DAY, via: 'pierSlots LAST_DAY' },
  goalMoney: { system: 'Money goal ($)', count: GOAL_MONEY, via: 'pierSlots GOAL_MONEY' },
};

export const FEATURE_COUNTS = Object.fromEntries(Object.entries(FEATURE_LEDGER).map(([k, v]) => [k, v.count]));

export function featureCountsLine() {
  const c = FEATURE_COUNTS;
  return (
    c.stalls + ' STALLS - ' + c.crowdSegments + ' SEGMENTS - ' +
    c.upgrades + ' UPGRADES - ' + c.forecastDays + '-DAY FORECAST'
  );
}
