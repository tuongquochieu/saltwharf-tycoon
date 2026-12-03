// Income you can watch arrive.
// Every sale throws five brass coins in a staggered arc from the
// customer's hand to the money plaque; when a coin lands the plaque
// pulses and the till sound rings.

export const COIN_TARGET = { x: 54, y: 14 }; // centre of the brass money plaque

export function launchCoins(state, fromX, fromY, count) {
  for (let i = 0; i < count; i += 1) {
    state.coins.push({
      x0: fromX + (i % 3) * 2,
      y0: fromY - (i % 2) * 3,
      t: -i * 3,
      dur: 22 + i * 2,
      lift: 32 + i * 6,
    });
  }
}

export function coinPos(coin) {
  const t = Math.max(0, Math.min(1, coin.t / coin.dur));
  const cx = (coin.x0 + COIN_TARGET.x) / 2;
  const cy = Math.min(coin.y0, COIN_TARGET.y) - coin.lift;
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return {
    x: a * coin.x0 + b * cx + c * COIN_TARGET.x,
    y: a * coin.y0 + b * cy + c * COIN_TARGET.y,
  };
}

export function stepCoins(state) {
  for (let i = state.coins.length - 1; i >= 0; i -= 1) {
    const coin = state.coins[i];
    coin.t += 1;
    if (coin.t >= coin.dur) {
      state.coins.splice(i, 1);
      state.plaquePulse = 7;
      state.events.push('coin');
    }
  }
  if (state.plaquePulse > 0) state.plaquePulse -= 1;
}
