// The crowd is the economy, and the crowd is three crowds.
// Locals know the wharf prices and haggle by walking away; strollers
// drift to the rope coils; tourists want a lamp for the walk home and
// barely look at the tag. Each segment carries its own wants and its
// own price tolerance, the weather bends both, and the queue at each
// counter turns the mixture into coins or into WALKED OFF labels.

import { rngInt, rngRange, rngWeighted } from './worldSeed.js';
import { STALL_ORDER, stallType, basePriceOf, GOODS } from './stallCatalog.js';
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

// share: slice of the crowd. tolerance: how far past the fair price this
// segment will still pay. affinity: what they came down the pier for.
export const SEGMENTS = [
  {
    id: 'local',
    name: 'LOCALS',
    share: 50,
    tolerance: 0.84,
    affinity: { lamp: 0.7, noodle: 2.2, coil: 1.0 },
    coat: '#3f6d78',
    hat: 1, // flat cap
    blurb: 'PRICE-SHY - NOODLES',
  },
  {
    id: 'stroller',
    name: 'STROLLERS',
    share: 32,
    tolerance: 1.0,
    affinity: { lamp: 0.9, noodle: 1.0, coil: 2.0 },
    coat: '#a87347',
    hat: 0, // bare hair
    blurb: 'STEADY - COILS',
  },
  {
    id: 'tourist',
    name: 'TOURISTS',
    share: 18,
    tolerance: 1.42,
    affinity: { lamp: 2.4, noodle: 0.8, coil: 1.0 },
    coat: '#6e4a6e',
    hat: 2, // wide brim
    blurb: 'PAYS UP - LAMPS',
  },
];

export function segmentById(id) {
  return SEGMENTS.find((s) => s.id === id) || SEGMENTS[0];
}

export function segmentShare(id) {
  const seg = segmentById(id);
  const total = SEGMENTS.reduce((sum, s) => sum + s.share, 0);
  return seg.share / total;
}

function pickSegment(rng) {
  return SEGMENTS[rngWeighted(rng, SEGMENTS.map((s) => s.share))];
}

// A customer's want is their segment's taste bent by today's weather.
function pickWant(rng, segment, weather) {
  const weights = GOODS.map((good) => (segment.affinity[good] || 1) * demandFor(weather, good));
  return GOODS[rngWeighted(rng, weights)];
}

export function spawnCustomer(state) {
  const weather = weatherOnDay(state, state.day);
  const segment = pickSegment(state.rng);
  const want = pickWant(state.rng, segment, weather);
  const berth = berthSelling(state, want);
  const customer = {
    id: state.nextCustomerId,
    x: -8,
    segment: segment.id,
    want,
    berthIndex: berth ? berth.index : -1,
    state: 'walk',
    queueOrder: 0,
    serveProgress: 0,
    patience: rngInt(state.rng, 500, 800),
    willingness:
      basePriceOf(want) *
      rngRange(state.rng, 0.8, 1.5) *
      segment.tolerance *
      willingnessBoost(weather, want),
    coat: segment.coat,
    hat: segment.hat,
    hopTimer: 0,
    bobPhase: state.nextCustomerId * 1.37,
  };
  state.nextCustomerId += 1;
  state.customers.push(customer);
  return customer;
}

export function addLabel(state, x, y, text, berthIndex, kind) {
  state.labels.push({ x, y, text, berthIndex, kind, ticks: LABEL_TICKS });
}

export function stepLabels(state) {
  for (let i = state.labels.length - 1; i >= 0; i -= 1) {
    state.labels[i].ticks -= 1;
    if (state.labels[i].ticks <= 0) state.labels.splice(i, 1);
  }
}

function lineAt(state, berthIndex) {
  return state.customers
    .filter((c) => c.berthIndex === berthIndex && (c.state === 'queue' || c.state === 'serve'))
    .sort((a, b) => a.queueOrder - b.queueOrder);
}

export function queueLengthAt(state, berthIndex) {
  return lineAt(state, berthIndex).length;
}

function walkOff(state, customer, text, kind) {
  customer.state = 'leave';
  addLabel(state, customer.x, 100, text, customer.berthIndex, kind);
  if (kind === 'dear') {
    state.tally.refused += 1;
    state.tally.bySegment[customer.segment].refused += 1;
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
    state.tally.bySegment[customer.segment].sold += 1;
    stall.soldToday += 1;
    stall.takingsToday += stall.price;
    stall.segSold[customer.segment] += 1;
    launchCoins(state, customer.x + 4, 126, 5);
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

// Who is on the boards right now, for the crowd panel.
export function crowdCounts(state) {
  const counts = { local: 0, stroller: 0, tourist: 0 };
  for (const c of state.customers) counts[c.segment] += 1;
  return counts;
}

export { STALL_ORDER, stallType };
