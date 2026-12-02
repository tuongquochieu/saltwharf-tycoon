// clerkShift.js — clerks work the counters. A stall with no clerk drops its
// CLOSED shutter and the crowd walks past; a second clerk serves twice as fast.

export const BASE_SERVE_TICKS = 58;
export const BASE_QUEUE = 3;

export function maxClerks(stall) {
  return stall && stall.secondClerk ? 2 : 1;
}

export function hireClerk(state, berthIndex) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  if (berth.stall.clerks >= maxClerks(berth.stall)) return false;
  berth.stall.clerks += 1;
  return true;
}

export function fireClerk(state, berthIndex) {
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  if (berth.stall.clerks <= 0) return false;
  berth.stall.clerks -= 1;
  return true;
}

export function isOpen(berth) {
  return !!(berth && berth.stall && berth.stall.clerks > 0);
}

export function serveTicksFor(stall) {
  const clerks = Math.max(1, stall.clerks);
  return Math.round(BASE_SERVE_TICKS / clerks);
}

export function queueCapFor(stall) {
  return stall && stall.secondClerk ? BASE_QUEUE + 2 : BASE_QUEUE;
}

export function totalClerks(state) {
  let n = 0;
  for (const berth of state.berths) {
    if (berth.stall) n += berth.stall.clerks;
  }
  return n;
}
