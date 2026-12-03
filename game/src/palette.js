// Saltwharf's fixed swatches: one warm world palette (wood, brass,
// teal water, fog grey) plus the shared UI-kit tints every panel,
// button and chip is cut from. World colours stay under thirty-two so
// the pier reads as one painted harbour, and every sprite painter,
// sky band and panel tile draws from this list and no other.

export const PAL = {
  ink: '#1b1714',
  inkSoft: '#241a12',
  inkDeep: '#120d09',
  board: '#9c6238',
  boardDark: '#6e452a',
  boardLight: '#c08a4e',
  boardPale: '#d9a868',
  rope: '#e4d4b0',
  ropeDim: '#c9b183',
  brass: '#e8b23e',
  brassLight: '#ffd968',
  brassDark: '#9a742a',
  brassDeep: '#7c5c1e',
  waterDeep: '#123a52',
  waterMid: '#1d4e63',
  waterLight: '#2f7d8c',
  waterPale: '#7fc8d6',
  fog: '#d5dde2',
  noodleRed: '#d94f30',
  noodleDark: '#8f2f22',
  lampGlow: '#ffe9a3',
  lampCore: '#fff6d8',
  up: '#7fb069',
  upLight: '#9ccb84',
  down: '#d9534f',
  downLight: '#e88a84',
  paper: '#efe6cf',
  paperDim: '#d8c9a3',
  shutter: '#5a4632',
  skin: '#e8b48c',
  teal: '#2fa8a0',
  tealDark: '#1f7a72',
  plum: '#9a5fb0',
  amber: '#f2a65a',
};

// UI kit tints: panel fills, hairlines and state colours. The kit is
// one family (Kenney-style single register) tinted for Saltwharf's
// brass-and-wood harbour: dark ink panels, brass primaries, paper ink.
export const UI = {
  panelInk: '#241a12',
  panelInkHi: '#33241a',
  panelWood: '#7c4f2c',
  panelWoodHi: '#c08a4e',
  panelBrass: '#e8b23e',
  panelBrassHi: '#ffd968',
  panelPaper: '#efe6cf',
  line: '#120d09',
  scrim: 'rgba(10,12,20,0.5)',
  hover: 'rgba(255,244,200,0.22)',
  dim: 'rgba(20,14,8,0.45)',
};

// Sky ramps per weather and phase, pre-banded into ten flat steps so
// the sky is painted with exact rectangles (never a per-frame
// gradient): zenith at the top, warm horizon at the bottom.
export const SKY_RAMPS = {
  dawn: ['#2e5f7a', '#7d9bb0', '#f2a65a'],
  day: ['#4fa8cf', '#8fd0e8', '#d8f0ee'],
  dusk: ['#2c3e6e', '#7a5a8c', '#e2703a'],
  fog: ['#7e97a1', '#b9cbc4', '#e8dfc2'],
  rain: ['#3d5a73', '#6f8fa3', '#a8bfc4'],
  gale: ['#4d5f66', '#7d8b96', '#c2bfa8'],
  night: ['#0a1626', '#16283e', '#274a63'],
};

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const ch = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Ten flat bands from a three-stop ramp: stops sit at 0, 0.62 and 1,
// matching the old graded sky's warmth placement.
export function skyBands(rampName) {
  const stops = SKY_RAMPS[rampName] || SKY_RAMPS.day;
  const bands = [];
  for (let i = 0; i < 10; i += 1) {
    const t = (i + 0.5) / 10;
    bands.push(t < 0.62 ? mixHex(stops[0], stops[1], t / 0.62) : mixHex(stops[1], stops[2], (t - 0.62) / 0.38));
  }
  return bands;
}

// Water bands, top (lit) to bottom (deep), day and night.
export const WATER_BANDS = {
  day: ['#2f7d8c', '#256578', '#1d4e63', '#173f52', '#123a52'],
  night: ['#1d3a52', '#16324a', '#122a3f', '#0e2438', '#081826'],
  sea: ['#3f8a96', '#2f6d78', '#245a66'],
  seaNight: ['#1d3a52', '#16324a', '#122a3f'],
};

// Segment coat colours, mirrored from the crowd module for chips and
// bubbles (the sim keeps its own copy on each customer).
export const SEGMENT_COATS = {
  local: '#3f6d78',
  stroller: '#a87347',
  tourist: '#6e4a6e',
};

// Accent per good, for bars, reflections and demand rows.
export const GOOD_ACCENTS = {
  lamp: '#f0c14a',
  noodle: '#d94f30',
  coil: '#2fa8a0',
};
