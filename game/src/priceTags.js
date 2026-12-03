// Painted prices and crate buying: the two levers pulled every morning.
// A price is a whole number of dollars on the stall's tag; stock arrives
// by the crate and stops at the shelf cap, so over-buying noodles is a
// decision the spoilage line will judge tonight.

import { stallType, CRATE_SIZE, basePriceOf } from './stallCatalog.js';
import { stockOf, shelfCapOf } from './pierSlots.js';
import { willingnessBoost, weatherOnDay } from './weatherDemand.js';
import { SEGMENTS, segmentShare } from './customerWalk.js';

export const PRICE_MIN = 1;
export const PRICE_MAX = 20;

export function setPrice(state, berthIndex, price) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  berth.stall.price = Math.max(PRICE_MIN, Math.min(PRICE_MAX, Math.round(price)));
  return true;
}

export function nudgePrice(state, berthIndex, delta) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  return setPrice(state, berthIndex, berth.stall.price + delta);
}

export function crateCost(typeId) {
  return stallType(typeId).stockCost * CRATE_SIZE;
}

export function buyStock(state, berthIndex) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return 0;
  const stall = berth.stall;
  const room = shelfCapOf(stall) - stockOf(stall);
  const units = Math.min(CRATE_SIZE, room);
  if (units <= 0) return 0;
  const cost = units * stallType(stall.typeId).stockCost;
  if (state.money < cost) return 0;
  state.money -= cost;
  state.tally.stockBought += cost;
  if (stall.good === 'noodle') stall.stockFresh += units;
  else stall.stock += units;
  return units;
}

export function takeFromShelf(stall) {
  if (stall.good === 'noodle') {
    if (stall.stockOld > 0) {
      stall.stockOld -= 1;
      return true;
    }
    if (stall.stockFresh > 0) {
      stall.stockFresh -= 1;
      return true;
    }
    return false;
  }
  if (stall.stock > 0) {
    stall.stock -= 1;
    return true;
  }
  return false;
}

// The price the panels hint at: the good's fair price bent by today's
// weather and by how price-shy the crowd segment that wants it most is.
// Locals drag the noodle hint down; tourists lift the lamp hint.
export function suggestedPrice(state, berthIndex) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return 0;
  const good = berth.stall.good;
  const weather = weatherOnDay(state, state.day);
  let weightedTolerance = 0;
  let weightSum = 0;
  for (const seg of SEGMENTS) {
    const w = segmentShare(seg.id) * (seg.affinity[good] || 0);
    weightedTolerance += w * seg.tolerance;
    weightSum += w;
  }
  const crowdTolerance = weightSum > 0 ? weightedTolerance / weightSum : 1;
  // Priced a touch under the crowd's median purse: the hint should sell
  // to most of the queue, not test exactly where refusals begin.
  const raw = basePriceOf(good) * willingnessBoost(weather, good) * crowdTolerance * 1.02;
  return Math.max(PRICE_MIN, Math.min(PRICE_MAX, Math.round(raw)));
}

// The price tag hangs from the stall sign's lower edge at the
// stall's right shoulder: beside the hero prop, never over it. The
// digits stay big - a price board reads "shop" at a glance - but the
// board no longer covers the goods it prices.
export function priceTagRect(berthIndex) {
  const cx = [70, 192, 314][berthIndex];
  return { x: cx + 20, y: 86, w: 48, h: 20 };
}
