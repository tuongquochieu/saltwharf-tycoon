// pierSlots.js — the pier itself: three berths on a boardwalk over the water,
// the world state they live in, and the lease action that builds a stall.

import { makeRng } from './worldSeed.js';
import { stallType } from './stallCatalog.js';
import { makeForecast } from './weatherDemand.js';

export const VIEW_W = 384;
export const VIEW_H = 240;
export const DECK_Y = 152; // top face of the boardwalk; feet stand here
export const DECK_FRONT_Y = 166; // front edge of the deck, water below
export const WATER_Y = 168;
export const SKY_WORD_Y = 46; // the weather word hangs in the sky here

export const BERTH_CENTERS = [70, 192, 314];
export const BERTH_W = 104;

export const START_MONEY = 220;
export const GOAL_MONEY = 1500;
export const LAST_DAY = 30;

export function berthLeft(index) {
  return BERTH_CENTERS[index] - BERTH_W / 2;
}

export function counterX(index) {
  return BERTH_CENTERS[index] + 16; // where the front customer stands
}

export function queueSpotX(index, spot) {
  return counterX(index) - 15 - spot * 14;
}

export function makeBerth(index) {
  return {
    index,
    centerX: BERTH_CENTERS[index],
    stall: null, // null = empty berth, else a stall record
  };
}

export function makeStall(typeId) {
  const t = stallType(typeId);
  return {
    typeId,
    good: t.good,
    price: t.basePrice,
    stock: 0, // lamps and coils: one pile
    stockFresh: 0, // noodles bought today
    stockOld: 0, // noodles left from yesterday; they spoil tonight
    clerks: 0,
    shelfUpgraded: false,
    secondClerk: false,
    serveTimer: 0,
    soldToday: 0,
  };
}

export function stockOf(stall) {
  if (!stall) return 0;
  if (stall.good === 'noodle') return stall.stockFresh + stall.stockOld;
  return stall.stock;
}

export function shelfCapOf(stall) {
  const base = stallType(stall.typeId).shelfCap;
  return stall.shelfUpgraded ? base * 2 : base;
}

export function emptyTally() {
  return { sales: 0, stockBought: 0, leases: 0, upgrades: 0, spoilage: 0, wages: 0, sold: 0, refused: 0, walkedOff: 0 };
}

export function makePier(seed) {
  const rng = makeRng(seed * 7919 + 13);
  return {
    seed,
    rng,
    screen: 'title', // title | play | ledger | win | lose
    money: START_MONEY,
    day: 1,
    forecast: makeForecast(rng, LAST_DAY),
    berths: [makeBerth(0), makeBerth(1), makeBerth(2)],
    customers: [],
    coins: [],
    labels: [],
    events: [],
    gangway: false, // rope gangway upgrade, pier-wide
    paintedSign: false, // painted sign upgrade, pier-wide
    tally: emptyTally(),
    lastLedger: null,
    dayTick: 0,
    spawnTimer: 30,
    nextCustomerId: 1,
    selectedBerth: -1,
    speed: 1,
    paused: false,
    muted: false,
    tick: 0,
    frozen: false,
    plaquePulse: 0,
    loseReason: '',
    buttons: [],
    mouse: { x: -1, y: -1 },
  };
}

export function leaseStall(state, berthIndex, typeId) {
  const berth = state.berths[berthIndex];
  const t = stallType(typeId);
  if (!berth || !t || berth.stall) return false;
  if (state.money < t.leaseCost) return false;
  state.money -= t.leaseCost;
  state.tally.leases += t.leaseCost;
  berth.stall = makeStall(typeId);
  return true;
}

export function berthSelling(state, good) {
  for (const berth of state.berths) {
    if (berth.stall && berth.stall.good === good) return berth;
  }
  return null;
}

export function berthAtPoint(state, x, y) {
  if (y < 52 || y > DECK_Y + 4) return -1;
  for (let i = 0; i < state.berths.length; i++) {
    if (x >= berthLeft(i) && x <= berthLeft(i) + BERTH_W) return i;
  }
  return -1;
}
