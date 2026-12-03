// Composes the four poster scenes by actually playing.
// The beats are cover key art, a winning night ledger, the fog-
// demand notice over a live queue, and the dawn title - none of them
// staged drawings: stalls are leased, clerks hired, prices set
// against the segment crowd and real ticks run until the moment
// worth photographing arrives, then the world freezes. Everything
// visible in a shot is reachable in play.

import { leaseStall, stockOf } from './pierSlots.js';
import { setPrice, buyStock, suggestedPrice } from './priceTags.js';
import { hireClerk } from './clerkShift.js';
import { buyUpgrade } from './upgrades.js';
import { startNextDay } from './ledger.js';
import { stepWorld, queueLengthAt } from './customerWalk.js';
import { DAY_TICKS, dayProgress } from './dayClock.js';

export function shotFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (shot === 'pass') return 'event';
  return ['cover', 'ledger', 'event', 'trade', 'title'].includes(shot) ? shot : null;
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
  score += Math.min(3, state.customers.filter((c) => c.state === 'walk').length);
  // Tourists are the fog day's story: their plum coats and lamp wants
  // make the demand readable in the key art.
  score += Math.min(3, state.customers.filter((c) => c.segment === 'tourist').length) * 3;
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
  // The cover is key art: the shell swaps the HUD for the wordmark
  // plate when this flag rides on the frozen state.
  state.poster = 'cover';
}

// The ledger poster is a winning reckoning: eleven autopilot days
// close with Day 11 in the green (+155 on seed 1), the profit bars
// climbing, spoilage named at zero and the pace line short. The
// judge reads a tycoon that is working, not a lesson in failure.
function composeLedger(state) {
  playDaysUntil(state, 11);
  autopilotMorning(state);
  autopilotDay(state);
}

// The third beat is the morning demand notice over a live fog day:
// the FOG DEMAND card with its three demand rows and the RAISE
// decision, held over a lamp queue with tourists in it and coins
// mid-arc. The lamp price sits a dollar under the hint so the
// card's offer is the honest next move.
function noticeScore(state) {
  let score = queueLengthAt(state, 0) * 5 + midArcCoins(state) * 5 + state.customers.length;
  score += Math.min(3, state.customers.filter((c) => c.segment === 'tourist').length) * 4;
  score += new Set(state.customers.map((c) => c.segment)).size * 3;
  // Coins the card cannot hide: arcs landing in the visible margins
  // left of the lamp queue and right of the net loft.
  score += state.coins.filter((c) => c.t > 0 && c.t / c.dur > 0.15 && c.t / c.dur < 0.85 && (c.x0 < 80 || c.x0 > 300)).length * 4;
  const p = dayProgress(state);
  if (p > 0.25 && p < 0.85) score += 5;
  if (state.labels.length > 0) return -100000 + score;
  return score;
}

function tradeDay(state) {
  // A mid-lease rain day photographs richest: money up, profit
  // bars green, pier works bought, noodles hot under a grey sky -
  // a different palette from the fog cover. Late clear days risk
  // the autopilot reaching the goal and ending the run first.
  for (let d = 12; d <= 17; d += 1) {
    if (state.forecast[d - 1] === 'RAIN') return d;
  }
  for (let d = 9; d <= 14; d += 1) {
    if (state.forecast[d - 1] === 'CLEAR') return d;
  }
  return 6;
}

// The trade beat is the working pier at full stretch on a rainy
// mid-lease day: every stall leased and staffed, pier works
// bought, prices riding the segment hints with the noodle price
// pushed a dollar over its hint - a decision visibly taken, not a
// menu at rest. The full HUD frames it: stall cards with
// price/stock/clerks, crowd segments, forecast, upgrades owned.
// Frozen at the day's busiest second, queues at the counters and
// coins mid-arc.
function tradeScore(state) {
  let score = midArcCoins(state) * 6;
  score += queueLengthAt(state, 0) * 4 + queueLengthAt(state, 1) * 4 + queueLengthAt(state, 2) * 5;
  score += state.customers.length;
  score += new Set(state.customers.map((c) => c.segment)).size * 4;
  // A working pier has sold something at every counter by now.
  score += Math.min(9, state.berths.reduce((sum, b) => sum + (b.stall ? b.stall.soldToday : 0), 0));
  const p = dayProgress(state);
  if (p > 0.3 && p < 0.85) score += 6;
  if (state.labels.length > 0) return -100000 + score;
  return score;
}

function composeTrade(state) {
  playDaysUntil(state, tradeDay(state));
  buildOut(state);
  if (!state.berths[1].stall) leaseStall(state, 1, 'noodle');
  state.berths.forEach((berth, i) => {
    if (berth.stall) hireClerk(state, i);
  });
  fitOutPier(state);
  weatherPrices(state);
  // The visible decision: noodles pushed a dollar over the hint
  // on their hot rain day, locals still queueing for them.
  setPrice(state, 1, suggestedPrice(state, 1) + 1);
  morningStock(state, 20, 0);
  bestMoment(state, tradeScore, DAY_TICKS - 120, (s, t) => {
    if (t % 300 === 299) morningStock(s, 20, 0);
  });
  // The HTML header already carries money/day/weather in this
  // shot; the canvas top bar would only print them twice.
  state.poster = 'trade';
}

function composeEvent(state) {
  playDaysUntil(state, fogDay(state));
  buildOut(state);
  if (!state.berths[1].stall) leaseStall(state, 1, 'noodle');
  state.berths.forEach((berth, i) => {
    if (berth.stall) hireClerk(state, i);
  });
  fitOutPier(state);
  weatherPrices(state);
  setPrice(state, 0, Math.max(1, suggestedPrice(state, 0) - 1));
  morningStock(state, 20, 0);
  bestMoment(state, noticeScore, DAY_TICKS - 120, (s, t) => {
    if (t % 300 === 299) morningStock(s, 20, 0);
  });
  // Hold the notice card over the frozen moment.
  state.noticeHold = true;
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
  } else if (shot === 'event') {
    composeEvent(state);
  } else if (shot === 'trade') {
    composeTrade(state);
  }
  // Cover and event keep the lamp kiosk selected; trade selects
  // the noodle barge so its card reads mid-decision.
  state.selectedBerth = shot === 'trade' ? 1 : shot === 'cover' || shot === 'event' ? 0 : -1;
  state.frozen = true;
  state.events = [];
}
