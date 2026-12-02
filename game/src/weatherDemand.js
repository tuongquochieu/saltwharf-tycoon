// weatherDemand.js — the four weathers of the wharf and how each one bends
// demand: fog sells lamps, rain sells noodles, clear sells rope coils,
// and a gale empties the pier unless the rope gangway is rigged.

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
  return row[good] ?? 1;
}

export function demandArrow(weather, good) {
  const d = demandFor(weather, good);
  if (d >= 1.5) return 'up';
  if (d <= 0.75) return 'down';
  return 'flat';
}

export function footfallFor(weather, gangwayRigged) {
  if (weather !== 'GALE') return 1;
  return gangwayRigged ? GALE_FOOTFALL_RIGGED : GALE_FOOTFALL;
}

export function willingnessBoost(weather, good) {
  const d = demandFor(weather, good);
  if (d >= 1.5) return 1.3;
  if (d <= 0.75) return 0.85;
  return 1;
}

const WEATHER_WEIGHTS = [3, 3, 3, 1.2]; // FOG, RAIN, CLEAR, GALE

export function makeForecast(rng, days) {
  const forecast = [];
  let prev = -1;
  for (let d = 0; d < days; d++) {
    let idx;
    if (prev >= 0 && rng() < 0.35) {
      idx = prev; // weather lingers
    } else {
      idx = rngWeighted(rng, WEATHER_WEIGHTS);
    }
    forecast.push(WEATHERS[idx]);
    prev = idx;
  }
  return forecast;
}

export function weatherOnDay(state, day) {
  const i = Math.min(Math.max(day - 1, 0), state.forecast.length - 1);
  return state.forecast[i];
}

export function tomorrowWeather(state) {
  if (state.day >= state.forecast.length) return state.forecast[state.forecast.length - 1];
  return state.forecast[state.day];
}
