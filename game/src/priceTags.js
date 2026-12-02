// priceTags.js — painted prices and stock buying: the two levers the player
// pulls every morning, priced against the weather forecast.

import { stallType, CRATE_SIZE } from './stallCatalog.js';
import { stockOf, shelfCapOf } from './pierSlots.js';

export const PRICE_MIN = 1;
export const PRICE_MAX = 20;

export function setPrice(state, berthIndex, price) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  const clamped = Math.max(PRICE_MIN, Math.min(PRICE_MAX, Math.round(price)));
  berth.stall.price = clamped;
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
  const t = stallType(stall.typeId);
  const room = shelfCapOf(stall) - stockOf(stall);
  const units = Math.min(CRATE_SIZE, room);
  if (units <= 0) return 0;
  const cost = units * t.stockCost;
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

export function priceTagRect(berthIndex) {
  const cx = [70, 192, 314][berthIndex];
  return { x: cx + 20, y: 110, w: 38, h: 16 };
}
