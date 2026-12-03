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
import { DAY_TICKS, dayProgress } from './dayClock.js';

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

// A frozen poster should show the day's best second, not the first
// second that clears a bar. The cover and pass scenes play their day
// tick by tick, score every moment (coins mid-arc, queue depth, crowd
// size, segment mix), keep a snapshot of the highest-scoring one and
// restore it at the end. Every pixel in the shot is still a moment
// the simulation genuinely reached.
function snapshotState(state) {
  const { rng, ...rest } = state;
  return JSON.parse(JSON.stringify(rest));
}

function restoreState(state, snap) {
  const rng = state.rng;
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, snap);
  state.rng = rng;
}

function midArcCoins(state) {
  return state.coins.filter((c) => c.t > 0 && c.t / c.dur > 0.15 && c.t / c.dur < 0.85).length;
}

function coverScore(state) {
  let score = midArcCoins(state) * 6;
  score += queueLengthAt(state, 0) * 4 + queueLengthAt(state, 1) * 4 + queueLengthAt(state, 2) * 4;
  score += state.customers.length;
  score += new Set(state.customers.map((c) => c.segment)).size * 4;
  score += Math.min(3, state.customers.filter((c) => c.x > 285 && c.state === 'walk').length);
  if (state.plaquePulse > 0) score += 3;
  // Dusk is the poster's hour: lamps lit against a cooling sky read
  // richer than noon, so moments late in the day earn a bonus.
  const p = dayProgress(state);
  if (p > 0.55 && p < 0.92) score += 7;
  // A poster never shows a refusal: any live label (TOO DEAR, SOLD
  // OUT, WALKED OFF) disqualifies the moment outright, however busy
  // the counters are.
  if (state.labels.length > 0) return -100000 + score;
  return score;
}

function bestMoment(state, scoreFn, maxTicks, onTick) {
  let best = null;
  let bestScore = -Infinity;
  let t = 0;
  while (state.screen === 'play' && t < maxTicks) {
    if (onTick) onTick(state, t);
    stepWorld(state);
    t += 1;
    if (t < 150) continue;
    const score = scoreFn(state);
    if (score > bestScore) {
      bestScore = score;
      best = snapshotState(state);
    }
  }
  if (best) restoreState(state, best);
  return bestScore;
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

// The cover is the pier at full stretch: every fitting bought (the
// painted sign thickens the crowd and lengthens the queues the second
// clerks can hold), shelves stocked deep, then the best-scoring
// second of the foggy day frozen with coins mid-arc over three busy
// counters. A money floor keeps the till reading healthy.
function fitOutPier(state) {
  const order = [
    ['sign', -1],
    ['gangway', -1],
    ['shelf', 0],
    ['clerk2', 0],
    ['shelf', 1],
    ['shelf', 2],
    ['clerk2', 1],
    ['clerk2', 2],
  ];
  for (const [id, berth] of order) {
    const cost = { sign: 35, gangway: 40, shelf: 30, clerk2: 50 }[id];
    if (state.money - cost >= 250) buyUpgrade(state, id, berth);
  }
  state.berths.forEach((berth, i) => {
    if (berth.stall) hireClerk(state, i);
  });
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
  fitOutPier(state);
  weatherPrices(state);
  morningStock(state, 20, 0);
  bestMoment(state, coverScore, DAY_TICKS - 120, (s, t) => {
    if (t % 300 === 299) morningStock(s, 20, 0);
  });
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

function passScore(state) {
  let score = queueLengthAt(state, 0) * 3 + midArcCoins(state) * 4 + state.customers.length;
  if (state.labels.some((l) => l.text === 'WALKED OFF' && l.berthIndex === 1 && l.ticks > 30)) score += 16;
  return score;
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
  bestMoment(state, passScore, DAY_TICKS - 60, (s, t) => {
    if (t % 240 === 0 && stockOf(s.berths[0].stall) < 8) buyStock(s, 0);
  });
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
  // The cover and pass posters keep the lamp kiosk selected, so its
  // card and the pier-works panel read as a build menu mid-decision.
  state.selectedBerth = shot === 'cover' || shot === 'pass' ? 0 : -1;
  state.frozen = true;
  state.events = [];
}
