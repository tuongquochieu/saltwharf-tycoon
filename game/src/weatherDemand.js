// Weather is the wharf's second price-setter.
// Fog sends the crowd to the lamp kiosk, rain to the noodle barge, a clear
// sky to the net loft, and a gale thins the boards to a trickle unless the
// rope gangway is rigged. The forecast is rolled once for the whole lease,
// so tomorrow is always readable before tonight's stock order.

import { rngWeighted } from './worldSeed.js';

export const WEATHERS = ['FOG', 'RAIN', 'CLEAR', 'GALE'];

export const DEMAND = {
  FOG: { lamp: 2.3, noodle: 0.6, coil: 0.8 },
  RAIN: { lamp: 0.7, noodle: 2.3, coil: 0.6 },
  CLEAR: { lamp: 0.8, noodle: 1.0, coil: 2.1 },
  GALE: { lamp: 0.5, noodle: 0.5, coil: 0.5 },
};

export const GALE_FOOTFALL = 0.35;
export const GALE_FOOTFALL_RIGGED = 0.9;

export function demandFor(weather, good) {
  const row = DEMAND[weather] || DEMAND.CLEAR;
  return row[good] === undefined ? 1 : row[good];
}

export function demandArrow(weather, good) {
  const d = demandFor(weather, good);
  if (d >= 1.5) return 'up';
  if (d <= 0.75) return 'down';
  return 'flat';
}

export function demandWord(weather, good) {
  const arrow = demandArrow(weather, good);
  if (arrow === 'up') return 'HOT';
  if (arrow === 'down') return 'COLD';
  return 'STEADY';
}

// The good today's weather is pushing hardest, for ledger advice lines.
export function hottestGood(weather) {
  let best = 'lamp';
  for (const good of ['lamp', 'noodle', 'coil']) {
    if (demandFor(weather, good) > demandFor(weather, best)) best = good;
  }
  return best;
}

export function footfallFor(weather, gangwayRigged) {
  if (weather !== 'GALE') return 1;
  return gangwayRigged ? GALE_FOOTFALL_RIGGED : GALE_FOOTFALL;
}

// A wanted good loosens purses; an unwanted one tightens them.
export function willingnessBoost(weather, good) {
  const d = demandFor(weather, good);
  if (d >= 1.5) return 1.28;
  if (d <= 0.75) return 0.86;
  return 1;
}

const WEATHER_WEIGHTS = [3, 3, 3, 1.2]; // FOG, RAIN, CLEAR, GALE

export function makeForecast(rng, days) {
  const forecast = [];
  let previous = -1;
  for (let d = 0; d < days; d += 1) {
    let idx;
    if (previous >= 0 && rng() < 0.35) {
      idx = previous; // harbour weather lingers a day or two
    } else {
      idx = rngWeighted(rng, WEATHER_WEIGHTS);
    }
    forecast.push(WEATHERS[idx]);
    previous = idx;
  }
  return forecast;
}

export function weatherOnDay(state, day) {
  const i = Math.min(Math.max(day - 1, 0), state.forecast.length - 1);
  return state.forecast[i];
}

export function tomorrowWeather(state) {
  return weatherOnDay(state, state.day + 1);
}

export function forecastStrip(state, count) {
  const strip = [];
  for (let d = state.day; d < state.day + count; d += 1) {
    strip.push({ day: d, weather: weatherOnDay(state, d) });
  }
  return strip;
}
