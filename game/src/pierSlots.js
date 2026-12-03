// The pier itself: three berths on a boardwalk over the water, the world
// state they live in, and the lease action that builds a stall on a berth.
// Coordinates are in the 384x240 canvas world; the HTML panels beside the
// canvas read the same state but never write to it except through actions.

import { makeRng } from './worldSeed.js';
import { stallType } from './stallCatalog.js';
import { makeForecast } from './weatherDemand.js';

export const VIEW_W = 384;
export const VIEW_H = 240;
export const DECK_Y = 152; // top face of the boards; feet stand here
export const DECK_FRONT_Y = 166;
export const WATER_Y = 168;
export const HUD_H = 30; // canvas top strip; the sky starts below it

export const BERTH_CENTERS = [70, 192, 314];
export const BERTH_W = 104;

export const START_MONEY = 220;
export const GOAL_MONEY = 1500;
export const LAST_DAY = 30;

export function berthLeft(index) {
  return BERTH_CENTERS[index] - BERTH_W / 2;
}

export function counterX(index) {
  return BERTH_CENTERS[index] + 16; // where the customer being served stands
}

export function queueSpotX(index, spot) {
  return counterX(index) - 15 - spot * 14;
}

export function makeBerth(index) {
  return { index, centerX: BERTH_CENTERS[index], stall: null };
}

export function makeStall(typeId) {
  const t = stallType(typeId);
  return {
    typeId,
    good: t.good,
    price: t.basePrice,
    stock: 0, // lamps and coils keep in one pile
    stockFresh: 0, // noodles bought today
    stockOld: 0, // noodles carried over; they spoil tonight
    clerks: 0,
    shelfUpgraded: false,
    secondClerk: false,
    serveTimer: 0,
    soldToday: 0,
    takingsToday: 0,
  };
}

export function stockOf(stall) {
  if (!stall) return 0;
  return stall.good === 'noodle' ? stall.stockFresh + stall.stockOld : stall.stock;
}

export function shelfCapOf(stall) {
  const base = stallType(stall.typeId).shelfCap;
  return stall.shelfUpgraded ? base * 2 : base;
}

// One day's money movements, reset every dawn. Segment counters let the
// panels show who actually bought: locals, strollers or tourists.
export function emptyTally() {
  return {
    sales: 0,
    stockBought: 0,
    leases: 0,
    upgrades: 0,
    spoilage: 0,
    wages: 0,
    sold: 0,
    refused: 0,
    walkedOff: 0,
    bySegment: {
      local: { sold: 0, refused: 0 },
      stroller: { sold: 0, refused: 0 },
      tourist: { sold: 0, refused: 0 },
    },
  };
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
    events: [], // sound cues drained by the shell each frame
    gangway: false,
    paintedSign: false,
    tally: emptyTally(),
    history: [], // closed-day ledger records, oldest first
    lastLedger: null,
    dayTick: 0,
    spawnTimer: 30,
    nextCustomerId: 1,
    selectedBerth: -1,
    speed: 1,
    paused: false,
    muted: false,
    tick: 0,
    frozen: false, // screenshot scenes hold one composed moment
    plaquePulse: 0,
    loseReason: '',
    buttons: [], // canvas click targets registered while drawing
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
  state.selectedBerth = berthIndex;
  return true;
}

export function berthSelling(state, good) {
  for (const berth of state.berths) {
    if (berth.stall && berth.stall.good === good) return berth;
  }
  return null;
}

export function builtBerths(state) {
  return state.berths.filter((b) => b.stall).length;
}

export function berthAtPoint(state, x, y) {
  if (y < HUD_H + 20 || y > DECK_Y + 6) return -1;
  for (let i = 0; i < state.berths.length; i += 1) {
    if (x >= berthLeft(i) && x <= berthLeft(i) + BERTH_W) return i;
  }
  return -1;
}
