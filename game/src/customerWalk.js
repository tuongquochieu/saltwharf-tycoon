// customerWalk.js — the crowd is the economy: people stroll the pier with a
// want over their heads, queue at counters, pay in arcing coins, or refuse
// and walk off. stepWorld advances the whole simulation one tick.

import { rngInt, rngRange, rngWeighted } from './worldSeed.js';
import { STALL_ORDER, stallType } from './stallCatalog.js';
import { counterX, queueSpotX, berthSelling, stockOf } from './pierSlots.js';
import { demandFor, footfallFor, willingnessBoost, weatherOnDay } from './weatherDemand.js';
import { takeFromShelf } from './priceTags.js';
import { isOpen, serveTicksFor, queueCapFor } from './clerkShift.js';
import { footfallBoost } from './upgrades.js';
import { launchCoins, stepCoins } from './coinFlight.js';
import { stepClock } from './dayClock.js';
import { closeDay } from './ledger.js';

export const WALK_SPEED = 1.05; // pixels per tick
export const MAX_CUSTOMERS = 16;
export const LABEL_TICKS = 90;

export function spawnCustomer(state) {
  const weather = weatherOnDay(state, state.day);
  const weights = STALL_ORDER.map((id) => demandFor(weather, stallType(id).good));
  const want = stallType(STALL_ORDER[rngWeighted(state.rng, weights)]).good;
  const berth = berthSelling(state, want);
  const base = stallType(STALL_ORDER.find((id) => stallType(id).good === want)).basePrice;
  const customer = {
    id: state.nextCustomerId++,
    x: -8,
    want,
    berthIndex: berth ? berth.index : -1,
    state: 'walk',
    queueOrder: 0,
    serveProgress: 0,
    patience: rngInt(state.rng, 500, 800),
    willingness: base * rngRange(state.rng, 0.75, 1.65) * willingnessBoost(weather, want),
    coat: rngInt(state.rng, 0, 5),
    hat: rngInt(state.rng, 0, 2),
    hopTimer: 0,
    bobPhase: state.nextCustomerId * 1.37,
  };
  state.customers.push(customer);
  return customer;
}

export function addLabel(state, x, y, text, berthIndex, kind) {
  state.labels.push({ x, y, text, berthIndex, kind, ticks: LABEL_TICKS });
}

export function stepLabels(state) {
  for (let i = state.labels.length - 1; i >= 0; i--) {
    state.labels[i].ticks -= 1;
    if (state.labels[i].ticks <= 0) state.labels.splice(i, 1);
  }
}

function lineAt(state, berthIndex) {
  return state.customers
    .filter((c) => c.berthIndex === berthIndex && (c.state === 'queue' || c.state === 'serve'))
    .sort((a, b) => a.queueOrder - b.queueOrder);
}

function walkOff(state, customer, text, kind) {
  customer.state = 'leave';
  addLabel(state, customer.x, 100, text, customer.berthIndex, kind);
  if (kind === 'dear') {
    state.tally.refused += 1;
    state.events.push('refuse');
  } else {
    state.tally.walkedOff += 1;
    state.events.push('walkoff');
  }
}

function resolveSale(state, berth, customer) {
  const stall = berth.stall;
  if (stockOf(stall) <= 0) {
    walkOff(state, customer, 'SOLD OUT', 'out');
    return;
  }
  if (stall.price <= customer.willingness) {
    takeFromShelf(stall);
    state.money += stall.price;
    state.tally.sales += stall.price;
    state.tally.sold += 1;
    stall.soldToday += 1;
    launchCoins(state, customer.x + 4, 126, 3);
    customer.state = 'leave';
    customer.hopTimer = 9;
    state.events.push('buy');
  } else {
    walkOff(state, customer, 'TOO DEAR', 'dear');
  }
}

function moveToward(customer, targetX, speed) {
  const dx = targetX - customer.x;
  if (Math.abs(dx) <= speed) {
    customer.x = targetX;
    return true;
  }
  customer.x += Math.sign(dx) * speed;
  return false;
}

export function stepCustomers(state) {
  const weather = weatherOnDay(state, state.day);
  // Spawning: the painted sign and a rigged gangway both thicken the crowd.
  state.spawnTimer -= 1;
  if (state.spawnTimer <= 0) {
    if (state.customers.length < MAX_CUSTOMERS) spawnCustomer(state);
    const flow = footfallFor(weather, state.gangway) * footfallBoost(state);
    state.spawnTimer = Math.max(8, Math.round((56 * rngRange(state.rng, 0.7, 1.3)) / flow));
  }

  // Walkers head for their berth's queue tail, or stroll through and leave.
  for (const customer of state.customers) {
    if (customer.hopTimer > 0) customer.hopTimer -= 1;
    if (customer.state === 'walk') {
      if (customer.berthIndex < 0) {
        customer.x += WALK_SPEED;
        if (customer.x > 392) customer.state = 'gone';
        continue;
      }
      const berth = state.berths[customer.berthIndex];
      const approach = counterX(customer.berthIndex) - 16;
      if (moveToward(customer, approach, WALK_SPEED)) {
        if (!isOpen(berth)) {
          walkOff(state, customer, 'WALKED OFF', 'closed');
        } else if (lineAt(state, customer.berthIndex).length >= 1 + queueCapFor(berth.stall)) {
          walkOff(state, customer, 'WALKED OFF', 'full');
        } else {
          customer.state = 'queue';
          customer.queueOrder = state.tick * 100 + customer.id;
          customer.serveProgress = 0;
        }
      }
    } else if (customer.state === 'leave') {
      customer.x += WALK_SPEED * 1.15;
      if (customer.x > 392) customer.state = 'gone';
    }
  }

  // Queues shuffle forward; the front customer is served at the counter.
  for (const berth of state.berths) {
    if (!berth.stall) continue;
    const line = lineAt(state, berth.index);
    line.forEach((customer, position) => {
      customer.patience -= 1;
      if (customer.patience <= 0) {
        walkOff(state, customer, 'WALKED OFF', 'tired');
        return;
      }
      if (position === 0) {
        customer.state = 'serve';
        if (moveToward(customer, counterX(berth.index), WALK_SPEED)) {
          if (!isOpen(berth)) {
            walkOff(state, customer, 'WALKED OFF', 'closed');
            return;
          }
          customer.serveProgress += 1;
          if (customer.serveProgress >= serveTicksFor(berth.stall)) {
            resolveSale(state, berth, customer);
          }
        }
      } else {
        customer.state = 'queue';
        moveToward(customer, queueSpotX(berth.index, position - 1), WALK_SPEED);
      }
    });
  }

  state.customers = state.customers.filter((c) => c.state !== 'gone');
}

export function stepWorld(state) {
  if (state.screen !== 'play') return;
  state.tick += 1;
  if (stepClock(state)) {
    closeDay(state);
    return;
  }
  stepCustomers(state);
  stepCoins(state);
  stepLabels(state);
}

export function queueLengthAt(state, berthIndex) {
  return lineAt(state, berthIndex).length;
}
