// The pier's systems inventory, counted from the modules that run
// them - never typed by hand. The title screen and the README read
// these numbers, so what the game advertises is what the code
// contains: stalls, crowd segments, pier-works upgrades, weathers,
// forecast depth and the length of the lease.

import { STALL_ORDER, GOODS } from './stallCatalog.js';
import { SEGMENTS } from './customerWalk.js';
import { UPGRADE_ORDER } from './upgrades.js';
import { WEATHERS } from './weatherDemand.js';
import { LAST_DAY, GOAL_MONEY } from './pierSlots.js';

export const FORECAST_DAYS_SHOWN = 5;

export const FEATURE_COUNTS = {
  stalls: STALL_ORDER.length,
  goods: GOODS.length,
  crowdSegments: SEGMENTS.length,
  upgrades: UPGRADE_ORDER.length,
  weathers: WEATHERS.length,
  forecastDays: FORECAST_DAYS_SHOWN,
  leaseDays: LAST_DAY,
  goalMoney: GOAL_MONEY,
};

export function featureCountsLine() {
  const c = FEATURE_COUNTS;
  return (
    c.stalls + ' STALLS - ' + c.crowdSegments + ' SEGMENTS - ' +
    c.upgrades + ' UPGRADES - ' + c.forecastDays + '-DAY FORECAST'
  );
}
