// Clerks work the counters. A stall with nobody behind it drops its
// CLOSED shutter and the crowd walks past; a second clerk (behind the
// second-clerk upgrade) serves roughly twice as fast and holds a longer
// queue before people give up and walk off.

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

export function crewLine(berth) {
  if (!berth || !berth.stall) return 'NO STALL';
  if (berth.stall.clerks === 0) return 'SHUTTER DOWN - HIRE A CLERK';
  return berth.stall.clerks + (berth.stall.clerks === 1 ? ' CLERK' : ' CLERKS') + ' ON';
}
