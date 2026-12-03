// One trading day on the pier, in fixed ticks.
// Dawn crowds, a long bright middle, lamps lit at dusk, then the bell
// and the ledger. The clock only counts ticks; the shell decides how
// many ticks a real second holds, so replays never drift.

export const TICKS_PER_SECOND = 30;
export const DAY_TICKS = 2700; // ninety seconds of trading

export function dayProgress(state) {
  return Math.min(1, state.dayTick / DAY_TICKS);
}

export function sunHeight(state) {
  return Math.sin(dayProgress(state) * Math.PI); // 0 at dawn/dusk, 1 at noon
}

export function isDusk(state) {
  return dayProgress(state) > 0.78;
}

export function phaseName(state) {
  const p = dayProgress(state);
  if (p < 0.12) return 'DAWN';
  if (p < 0.45) return 'MORNING';
  if (p < 0.78) return 'AFTERNOON';
  return 'DUSK';
}

// Advances one tick; returns true on the tick the day bell rings.
export function stepClock(state) {
  state.dayTick += 1;
  return state.dayTick >= DAY_TICKS;
}

export function ticksLeftToday(state) {
  return Math.max(0, DAY_TICKS - state.dayTick);
}
