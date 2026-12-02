// shotDirector.js — composes the four poster scenes (cover, ledger, pass,
// title) by actually playing: leasing stalls, hiring clerks, setting prices
// and running real ticks until the moment worth photographing arrives.

import { leaseStall, stockOf } from './pierSlots.js';
import { setPrice, buyStock } from './priceTags.js';
import { hireClerk, fireClerk } from './clerkShift.js';
import { buyUpgrade } from './upgrades.js';
import { weatherOnDay } from './weatherDemand.js';
import { startNextDay } from './ledger.js';
import { stepWorld, queueLengthAt } from './customerWalk.js';
import { DAY_TICKS } from './dayClock.js';

export function shotFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  return ['cover', 'ledger', 'pass', 'title'].includes(shot) ? shot : null;
}

export function weatherPrices(state) {
  const table = {
    FOG: { lamp: 7, noodle: 4, coil: 5 },
    RAIN: { lamp: 5, noodle: 5, coil: 4 },
    CLEAR: { lamp: 5, noodle: 4, coil: 6 },
    GALE: { lamp: 5, noodle: 4, coil: 4 },
  };
  const prices = table[weatherOnDay(state, state.day)];
  state.berths.forEach((berth, i) => {
    if (berth.stall) setPrice(state, i, prices[berth.stall.good]);
  });
}

export function morningStock(state, target, reserve) {
  state.berths.forEach((berth, i) => {
    if (!berth.stall) return;
    let guard = 0;
    while (stockOf(berth.stall) < target && state.money > reserve && guard < 6) {
      if (buyStock(state, i) === 0) break;
      guard += 1;
    }
  });
}

export function buildOut(state) {
  if (!state.berths[0].stall) leaseStall(state, 0, 'lamp');
  if (!state.berths[2].stall) leaseStall(state, 2, 'net');
  if (!state.berths[1].stall && state.money >= 150) leaseStall(state, 1, 'noodle');
  state.berths.forEach((berth, i) => {
    if (berth.stall) hireClerk(state, i);
  });
}

export function autopilotMorning(state) {
  buildOut(state);
  weatherPrices(state);
  morningStock(state, 9, 30);
}

export function playWholeDay(state) {
  let guard = 0;
  while (state.screen === 'play' && guard < DAY_TICKS + 400) {
    stepWorld(state);
    guard += 1;
  }
}

export function runUntil(state, predicate, maxTicks) {
  let ticks = 0;
  while (ticks < maxTicks && state.screen === 'play') {
    if (predicate(state)) return true;
    stepWorld(state);
    ticks += 1;
  }
  return predicate(state);
}

function playDaysUntil(state, targetDay) {
  while (state.day < targetDay && state.screen === 'play') {
    autopilotMorning(state);
    playWholeDay(state);
    if (state.screen === 'ledger') startNextDay(state);
    else break;
  }
}

function allBuilt(state) {
  return state.berths.every((b) => b.stall && b.stall.clerks > 0);
}

function composeCover(state) {
  let target = -1;
  for (let d = 4; d <= 14; d++) {
    if (state.forecast[d - 1] === 'FOG' && state.forecast[d] === 'RAIN') {
      target = d;
      break;
    }
  }
  if (target < 0) {
    for (let d = 4; d <= 14; d++) {
      if (state.forecast[d - 1] === 'FOG') {
        target = d;
        break;
      }
    }
  }
  if (target < 0) target = 6;
  playDaysUntil(state, target);
  buildOut(state);
  if (!allBuilt(state)) {
    // Force the third lease if the purse allows; the cover needs all three open.
    if (!state.berths[1].stall) leaseStall(state, 1, 'noodle');
    state.berths.forEach((berth, i) => {
      if (berth.stall) hireClerk(state, i);
    });
  }
  setPrice(state, 0, 7);
  setPrice(state, 1, 4);
  setPrice(state, 2, 5);
  morningStock(state, 11, 0);
  const lampIdx = 0;
  runUntil(
    state,
    (s) =>
      s.coins.some((c) => c.t >= 5 && c.t <= 17) &&
      s.customers.length >= 7 &&
      queueLengthAt(s, lampIdx) >= 2 &&
      s.customers.some((c) => c.x > 285 && c.state === 'walk'),
    DAY_TICKS - 200,
  );
}

// Tuned against the seeded sim so Day 6 closes at exactly -18: lamps and
// coils sold cheap on Day 5, noodles priced past the crowd until twelve
// bowls spoil, full shelves rebought, and one late coil top-up.
function composeLedger(state) {
  playDaysUntil(state, 5);
  autopilotMorning(state);
  setPrice(state, 0, 4);
  setPrice(state, 1, 7);
  setPrice(state, 2, 4);
  buyStock(state, 1);
  buyStock(state, 1);
  playWholeDay(state);
  if (state.screen === 'ledger') startNextDay(state);
  buildOut(state);
  state.berths.forEach((berth, i) => {
    if (berth.stall) hireClerk(state, i);
  });
  setPrice(state, 0, 10);
  setPrice(state, 1, 7);
  setPrice(state, 2, 8);
  morningStock(state, 12, 0);
  let t = 0;
  while (state.screen === 'play' && t < DAY_TICKS + 400) {
    if (t === 600) buyStock(state, 2);
    stepWorld(state);
    t += 1;
  }
}

function composePass(state) {
  let target = 7;
  for (let d = 4; d <= 14; d++) {
    if (state.forecast[d - 1] === 'FOG') {
      target = d;
      break;
    }
  }
  playDaysUntil(state, target);
  buildOut(state);
  if (!state.berths[1].stall) leaseStall(state, 1, 'noodle');
  buyUpgrade(state, 'sign', -1); // the painted sign thickens the crowd
  buyUpgrade(state, 'shelf', 0); // fog eats lamps; the big shelf keeps up
  hireClerk(state, 0);
  hireClerk(state, 2);
  while (state.berths[1].stall && state.berths[1].stall.clerks > 0) fireClerk(state, 1);
  weatherPrices(state);
  setPrice(state, 0, 6);
  morningStock(state, 24, 0);
  let t = 0;
  while (state.screen === 'play' && t < DAY_TICKS - 60) {
    const ready =
      state.coins.some((c) => c.t >= 5 && c.t <= 17) &&
      queueLengthAt(state, 0) >= 3 &&
      state.labels.some((l) => l.text === 'WALKED OFF' && l.berthIndex === 1 && l.ticks > 45);
    if (ready) break;
    if (t % 240 === 0 && stockOf(state.berths[0].stall) < 8) buyStock(state, 0);
    stepWorld(state);
    t += 1;
  }
}

export function composeShot(state, shot) {
  state.screen = 'play';
  if (shot === 'title') {
    state.screen = 'title';
    state.tick = 140;
  } else if (shot === 'cover') {
    composeCover(state);
  } else if (shot === 'ledger') {
    composeLedger(state);
  } else if (shot === 'pass') {
    composePass(state);
  }
  state.selectedBerth = -1;
  state.frozen = true;
  state.events = [];
}
