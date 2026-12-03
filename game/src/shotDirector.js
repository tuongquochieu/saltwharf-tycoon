// Composes the four poster scenes by actually playing.
// Cover, ledger, pass and title are not staged drawings: stalls are
// leased, clerks hired, prices set against the segment crowd and real
// ticks run until the moment worth photographing arrives, then the
// world freezes. Everything visible in a shot is reachable in play.

import { leaseStall, stockOf } from './pierSlots.js';
import { setPrice, buyStock, suggestedPrice } from './priceTags.js';
import { hireClerk, fireClerk } from './clerkShift.js';
import { buyUpgrade } from './upgrades.js';
import { startNextDay } from './ledger.js';
import { stepWorld, queueLengthAt } from './customerWalk.js';
import { DAY_TICKS } from './dayClock.js';

export function shotFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  return ['cover', 'ledger', 'pass', 'title'].includes(shot) ? shot : null;
}

// Morning prices follow the panels' hint: weather bent by which crowd
// segment wants each good most. Tourists lift lamps, locals hold
// noodles down, strollers keep coils honest.
export function weatherPrices(state) {
  state.berths.forEach((berth, i) => {
    if (berth.stall) setPrice(state, i, suggestedPrice(state, i));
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
  morningStock(state, 11, 10);
  // Spend spare cash the way a careful player would: sign first for
  // footfall, then shelves where the shelf keeps emptying.
  if (state.money > 420 && !state.paintedSign) buyUpgrade(state, 'sign', -1);
  if (state.money > 520 && !state.gangway) buyUpgrade(state, 'gangway', -1);
  state.berths.forEach((berth, i) => {
    if (berth.stall && state.money > 460 && !berth.stall.shelfUpgraded) buyUpgrade(state, 'shelf', i);
  });
}

export function playWholeDay(state) {
  let guard = 0;
  while (state.screen === 'play' && guard < DAY_TICKS + 400) {
    stepWorld(state);
    guard += 1;
  }
}

// A played day, not just a watched one: the autopilot tops shelves back
// up at midday and again at dusk, the way a player watching SOLD OUT
// labels would. Without this the morning stock runs dry by afternoon
// and the walk-off count measures the autopilot, not the game.
export function autopilotDay(state) {
  let t = 0;
  while (state.screen === 'play' && t < DAY_TICKS + 400) {
    if (t === 900 || t === 1800) morningStock(state, 11, 10);
    stepWorld(state);
    t += 1;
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
    autopilotDay(state);
    if (state.screen === 'ledger') startNextDay(state);
    else break;
  }
}

function allBuilt(state) {
  return state.berths.every((b) => b.stall && b.stall.clerks > 0);
}

function fogDay(state) {
  for (let d = 4; d <= 14; d += 1) {
    if (state.forecast[d - 1] === 'FOG' && state.forecast[d] === 'RAIN') return d;
  }
  for (let d = 4; d <= 14; d += 1) {
    if (state.forecast[d - 1] === 'FOG') return d;
  }
  return 6;
}

function composeCover(state) {
  playDaysUntil(state, fogDay(state));
  buildOut(state);
  if (!allBuilt(state)) {
    if (!state.berths[1].stall) leaseStall(state, 1, 'noodle');
    state.berths.forEach((berth, i) => {
      if (berth.stall) hireClerk(state, i);
    });
  }
  weatherPrices(state);
  morningStock(state, 11, 0);
  runUntil(
    state,
    (s) =>
      s.coins.some((c) => c.t >= 5 && c.t <= 17) &&
      s.customers.length >= 7 &&
      queueLengthAt(s, 0) >= 2 &&
      s.customers.some((c) => c.x > 285 && c.state === 'walk') &&
      new Set(s.customers.map((c) => c.segment)).size >= 2,
    DAY_TICKS - 200,
  );
}

// Day 6 closes in the red: noodles were over-bought on Day 5, then
// Day 6 prices everything past the crowd - locals refuse the bowls
// until they spoil, tourists balk at the lamps, wages still fall due,
// and the profit bars show five honest days and one lesson.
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
  setPrice(state, 0, 14);
  setPrice(state, 1, 9);
  setPrice(state, 2, 12);
  morningStock(state, 12, 0);
  let t = 0;
  while (state.screen === 'play' && t < DAY_TICKS + 400) {
    if (t === 600) {
      buyStock(state, 0);
      buyStock(state, 1);
      buyStock(state, 2);
    }
    stepWorld(state);
    t += 1;
  }
}

function composePass(state) {
  playDaysUntil(state, fogDay(state));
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
