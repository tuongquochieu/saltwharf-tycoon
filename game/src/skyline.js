// The backdrop: a graded sky, weather in the air, and the far shore.
// Warm key light against a cool fill is the pier's whole mood - an
// amber horizon under teal dusk, lamps answering from the boards.
// Everything is drawn from state.tick so a frozen poster frame is a
// frame the simulation genuinely reached.

import { PAL } from './drawPlaque.js';
import { weatherOnDay } from './weatherDemand.js';
import { dayProgress, sunHeight } from './dayClock.js';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// Sky ramps per weather and phase: [zenith, mid, horizon]. The horizon
// band carries the warmth; the zenith stays cool so the lamps pop.
const RAMPS = {
  dawn: ['#2e5f7a', '#7d9bb0', '#f2a65a'],
  day: ['#4fa8cf', '#8fd0e8', '#d8f0ee'],
  dusk: ['#2c3e6e', '#7a5a8c', '#e2703a'],
  fog: ['#8aa5ae', '#b9cbc4', '#e3ddc8'],
  rain: ['#3d5a73', '#6f8fa3', '#a8bfc4'],
  gale: ['#4d5f66', '#7d8b96', '#c2bfa8'],
  night: ['#0a1626', '#16283e', '#274a63'],
};

export function skyRampFor(state, mode) {
  if (mode === 'night') return RAMPS.night;
  if (mode === 'title') return RAMPS.dawn;
  const weather = weatherOnDay(state, state.day);
  if (weather === 'FOG') return RAMPS.fog;
  if (weather === 'RAIN') return RAMPS.rain;
  if (weather === 'GALE') return RAMPS.gale;
  const p = dayProgress(state);
  if (p < 0.12) return RAMPS.dawn;
  if (p > 0.8) return RAMPS.dusk;
  return RAMPS.day;
}

function gradient(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, stops[0]);
  g.addColorStop(0.62, stops[1]);
  g.addColorStop(1, stops[2]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

// A soft halo: radial gradient in additive mode, the cheap bloom of
// canvas 2D. Used for sun, moon and every lit lamp on the pier.
export function glow(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function drawClouds(ctx, state, mode) {
  const weather = mode === 'play' ? weatherOnDay(state, state.day) : 'CLEAR';
  const dark = weather === 'RAIN' || weather === 'GALE' || mode === 'night';
  const base = dark ? 'rgba(30,42,58,0.55)' : 'rgba(255,250,238,0.75)';
  const shade = dark ? 'rgba(18,28,42,0.5)' : 'rgba(214,196,170,0.55)';
  const drift = weather === 'GALE' ? state.tick * 0.7 : state.tick * 0.12;
  for (let i = 0; i < 5; i += 1) {
    const cx = (((i * 97 + 30 - drift) % 440) + 440) % 440 - 28;
    const cy = 40 + (i % 3) * 13;
    const w = 34 + (i % 3) * 12;
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, w, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - w * 0.4, cy + 2, w * 0.55, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.42, cy + 2, w * 0.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSunMoon(ctx, state, mode) {
  if (mode === 'night') {
    glow(ctx, 330, 42, 26, 'rgba(239,230,207,0.35)', 'rgba(239,230,207,0)');
    disc(ctx, 330, 42, 10, PAL.paper);
    disc(ctx, 326, 39, 8, '#16283e');
    for (let i = 0; i < 30; i += 1) {
      const sx = (i * 67 + 13) % 384;
      const sy = 6 + ((i * 31) % 66);
      const tw = 0.5 + 0.5 * Math.sin(state.tick * 0.05 + i * 1.7);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      rect(ctx, sx, sy, 1.6, 1.6, PAL.paper);
    }
    ctx.globalAlpha = 1;
    return;
  }
  const weather = mode === 'play' ? weatherOnDay(state, state.day) : 'CLEAR';
  if (weather !== 'CLEAR' && mode !== 'title') return;
  const p = mode === 'title' ? 0.82 : dayProgress(state);
  const sx = 250 + p * 110;
  const sy = 96 - (mode === 'title' ? 0.35 : sunHeight(state)) * 44;
  glow(ctx, sx, sy, 34, 'rgba(255,214,120,0.55)', 'rgba(255,214,120,0)');
  disc(ctx, sx, sy, 11, PAL.lampGlow);
  disc(ctx, sx, sy, 7.5, '#fff3c4');
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + state.tick * 0.004;
    ctx.strokeStyle = 'rgba(255,227,150,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
    ctx.lineTo(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20);
    ctx.stroke();
  }
}

function drawGulls(ctx, state) {
  ctx.strokeStyle = 'rgba(36,26,18,0.75)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const gx = (((i * 113 + 40 + state.tick * 0.22) % 430) + 430) % 430 - 20;
    const gy = 46 + i * 10 + Math.sin(state.tick * 0.04 + i * 2) * 2.4;
    const flap = Math.sin(state.tick * 0.18 + i * 1.3) * 2.2;
    ctx.beginPath();
    ctx.moveTo(gx - 5, gy + flap);
    ctx.quadraticCurveTo(gx - 1.5, gy - 2.6, gx, gy);
    ctx.quadraticCurveTo(gx + 1.5, gy - 2.6, gx + 5, gy + flap);
    ctx.stroke();
  }
}

// The far shore: a headland and its lighthouse, a parallax layer the
// pier stands in front of. The beam sweeps at dusk and night.
function drawFarShore(ctx, state, mode) {
  const night = mode === 'night';
  const head = night ? '#0f2233' : '#3d6b74';
  const headDark = night ? '#0a1a28' : '#2c545e';
  poly(ctx, [[0, 104], [30, 88], [64, 84], [98, 96], [118, 104]], head);
  poly(ctx, [[300, 104], [330, 92], [362, 90], [384, 98], [384, 104]], headDark);
  // Lighthouse on the left headland.
  const lx = 52;
  const ly = 84;
  rect(ctx, lx - 3, ly - 16, 7, 17, night ? '#7a6a52' : PAL.paper);
  rect(ctx, lx - 3, ly - 12, 7, 3.4, PAL.noodleRed);
  rect(ctx, lx - 3, ly - 5, 7, 3.4, PAL.noodleRed);
  rect(ctx, lx - 4.4, ly - 19, 9.8, 3.4, PAL.inkSoft);
  const duskish = night || mode === 'title' || (mode === 'play' && dayProgress(state) > 0.72);
  if (duskish) {
    disc(ctx, lx, ly - 17.4, 2.2, PAL.lampGlow);
    glow(ctx, lx, ly - 17.4, 13, 'rgba(246,214,124,0.5)', 'rgba(246,214,124,0)');
    const sweep = Math.sin(state.tick * 0.008) * 0.5;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,233,163,0.16)';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 17.4);
    ctx.lineTo(lx + Math.cos(sweep - 0.09) * 120, ly - 17.4 + Math.sin(sweep - 0.09) * 120);
    ctx.lineTo(lx + Math.cos(sweep + 0.09) * 120, ly - 17.4 + Math.sin(sweep + 0.09) * 120);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  // A distant sail crossing the bay.
  const bx = (((state.tick * 0.14) % 460) + 460) % 460 - 30;
  poly(ctx, [[bx, 100], [bx + 3, 90], [bx + 3, 100]], night ? '#5c5142' : PAL.paper);
  rect(ctx, bx - 2, 100, 9, 2.4, night ? '#0a1a28' : PAL.boardDark);
}

export function drawSky(ctx, state, mode) {
  const top = mode === 'play' && !state.posterCover ? 30 : 0;
  gradient(ctx, 0, top, 384, 104 - top, skyRampFor(state, mode));
  drawSunMoon(ctx, state, mode);
  drawClouds(ctx, state, mode);
  if (mode !== 'night') drawGulls(ctx, state);
  drawFarShore(ctx, state, mode);
  // Distant sea band with a sparkle path under the light.
  gradient(ctx, 0, 104, 384, 44, mode === 'night' ? ['#1d3a52', '#16324a', '#122a3f'] : ['#3f8a96', '#2f6d78', '#245a66']);
  ctx.fillStyle = mode === 'night' ? 'rgba(239,230,207,0.22)' : 'rgba(255,243,196,0.5)';
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 61 + ((state.tick >> 3) * 3)) % 384;
    const y = 110 + (i % 5) * 7;
    ctx.fillRect(x, y, 9, 1.6);
  }
}

export function drawWeatherEffects(ctx, state) {
  const weather = weatherOnDay(state, state.day);
  const t = state.tick;
  if (weather === 'FOG') {
    // Layered fog banks drifting at different depths, so the stalls
    // sit inside the weather instead of under a flat wash.
    const off = (t * 0.25) % 60;
    ctx.fillStyle = 'rgba(226,232,228,0.34)';
    ctx.fillRect(-60 + off, 54, 220, 15);
    ctx.fillRect(180 - off, 88, 260, 17);
    ctx.fillStyle = 'rgba(226,232,228,0.26)';
    ctx.fillRect(-40 + off * 1.4, 118, 300, 19);
    ctx.fillRect(120 - off, 138, 280, 12);
    ctx.fillStyle = 'rgba(240,244,240,0.16)';
    ctx.fillRect(-80 + off * 0.6, 70, 200, 10);
    ctx.fillRect(220 - off * 0.8, 104, 220, 10);
  } else if (weather === 'RAIN') {
    ctx.fillStyle = 'rgba(207,227,238,0.75)';
    for (let i = 0; i < 52; i += 1) {
      const x = (i * 53 + t * 3) % 388;
      const y = 30 + ((i * 37 + t * 9) % 122);
      ctx.fillRect(x, y, 1.4, 6);
    }
    // Splash rings where the rain lands on the boards.
    ctx.strokeStyle = 'rgba(207,227,238,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      const x = (i * 59 + ((t * 2) % 40)) % 384;
      const r = 1.5 + ((t + i * 13) % 9) * 0.5;
      ctx.beginPath();
      ctx.ellipse(x, 152 + (i % 3) * 4, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (weather === 'GALE') {
    ctx.fillStyle = 'rgba(232,226,212,0.5)';
    for (let i = 0; i < 24; i += 1) {
      const x = (((i * 61 - t * 6) % 420) + 420) % 420 - 20;
      const y = 36 + ((i * 29) % 104);
      ctx.fillRect(x, y, 15, 1.6);
    }
  }
}
