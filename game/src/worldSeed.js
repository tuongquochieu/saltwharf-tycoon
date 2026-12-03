// One seeded random stream drives the whole wharf.
// Weather, crowd mix and every customer's purse all draw from a mulberry32
// generator seeded by ?seed=N (default 1), so a screenshot scene and a
// scripted playtest replay the exact same harbour. Nothing here reads the
// wall clock or Math.random.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function draw() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const parsed = Number(params.get('seed'));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

// Float in [lo, hi).
export function rngRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

// Integer in [lo, hi] with both ends reachable.
export function rngInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Weighted choice: returns the winning index, weights need not be normalised.
export function rngWeighted(rng, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}
