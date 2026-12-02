// dayClock.js — one trading day on the pier: dawn crowds, a long bright
// middle, lamps lit at dusk, then the bell and the ledger.

export const TICKS_PER_SECOND = 30;
export const DAY_TICKS = 2700; // 90 seconds of trading

export function dayProgress(state) {
  return Math.min(1, state.dayTick / DAY_TICKS);
}

export function sunHeight(state) {
  const p = dayProgress(state);
  return Math.sin(p * Math.PI); // 0 at dawn and dusk, 1 at noon
}

export function isDusk(state) {
  return dayProgress(state) > 0.78;
}

export function stepClock(state) {
  state.dayTick += 1;
  return state.dayTick >= DAY_TICKS;
}

export function ticksLeftToday(state) {
  return Math.max(0, DAY_TICKS - state.dayTick);
}
