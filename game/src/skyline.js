// The backdrop: a banded sky, weather in the air, and the far shore.
// The sky is ten flat bands with a dithered seam (exact rectangles,
// never a per-frame gradient), clouds and gulls are atlas blits, and
// the lighthouse beam sweeps on the sim tick so a frozen poster frame
// is a frame the simulation genuinely reached. Warm horizon against a
// cool zenith is the pier's whole mood - lamps answer from the boards.

import { blit, blitCentered, rect } from './assets/atlas.js';
import { PAL, skyBands, WATER_BANDS } from './palette.js';
import { weatherOnDay } from './weatherDemand.js';
import { dayProgress, sunHeight } from './dayClock.js';

export function skyRampName(state, mode) {
  if (mode === 'night') return 'night';
  if (mode === 'title') return 'dawn';
  const weather = weatherOnDay(state, state.day);
  if (weather === 'FOG') return 'fog';
  if (weather === 'RAIN') return 'rain';
  if (weather === 'GALE') return 'gale';
  const p = dayProgress(state);
  if (p < 0.12) return 'dawn';
  if (p > 0.8) return 'dusk';
  return 'day';
}

function drawSkyBands(ctx, state, mode) {
  const top = mode === 'play' ? 30 : 0;
  const bands = skyBands(skyRampName(state, mode));
  const height = 104 - top;
  const bandH = height / bands.length;
  bands.forEach((color, i) => {
    rect(ctx, 0, top + i * bandH, 384, bandH + 1, color);
  });
  // Dithered seams: a deterministic speckle of the next band's colour
  // along each boundary, so no flat region survives at poster size.
  for (let i = 0; i < bands.length - 1; i += 1) {
    const y = Math.round(top + (i + 1) * bandH);
    ctx.fillStyle = bands[i + 1];
    for (let x = 0; x < 384; x += 3) {
      if (((x * 7 + i * 13) % 11) < 3) ctx.fillRect(x, y - 1, 2, 1);
    }
  }
}

function drawSunMoon(ctx, state, mode) {
  if (mode === 'night') {
    blit(ctx, 'fx/halo', 306, 18, { scale: 1, alpha: 0.4 });
    blit(ctx, 'sky/moon', 318, 30);
    for (let i = 0; i < 30; i += 1) {
      const sx = (i * 67 + 13) % 384;
      const sy = 6 + ((i * 31) % 60);
      const tw = ((state.tick >> 4) + i) % 3;
      ctx.globalAlpha = [0.35, 0.65, 0.95][tw];
      rect(ctx, sx, sy, 2, 2, PAL.paper);
    }
    ctx.globalAlpha = 1;
    return;
  }
  const weather = mode === 'play' || mode === 'cover' ? weatherOnDay(state, state.day) : 'CLEAR';
  if (weather !== 'CLEAR' && mode !== 'title') return;
  const p = mode === 'title' ? 0.82 : dayProgress(state);
  const sx = Math.round(250 + p * 110);
  const sy = Math.round(96 - (mode === 'title' ? 0.35 : sunHeight(state)) * 44);
  blitCentered(ctx, 'fx/halo', sx, sy, { scale: 1.5, alpha: 0.55 });
  blitCentered(ctx, 'sky/sun', sx, sy);
}

function drawClouds(ctx, state, mode) {
  const weather = mode === 'play' || mode === 'cover' ? weatherOnDay(state, state.day) : 'CLEAR';
  const dark = weather === 'RAIN' || weather === 'GALE' || mode === 'night';
  const drift = weather === 'GALE' ? (state.tick * 3) >> 2 : state.tick >> 3;
  for (let i = 0; i < 5; i += 1) {
    const cx = (((i * 97 + 30 - drift) % 440) + 440) % 440 - 28;
    const cy = 38 + (i % 3) * 13;
    const name = i % 2 === 0 ? (dark ? 'sky/cloud-dark-a' : 'sky/cloud-a') : (dark ? 'sky/cloud-dark-b' : 'sky/cloud-b');
    blit(ctx, name, cx, cy);
  }
}

function drawGulls(ctx, state) {
  for (let i = 0; i < 4; i += 1) {
    const gx = (((i * 113 + 40 + (state.tick >> 2)) % 430) + 430) % 430 - 20;
    const gy = 46 + i * 10 + Math.round(Math.sin(state.tick * 0.04 + i * 2) * 2);
    blit(ctx, ((state.tick >> 3) + i) % 2 === 0 ? 'sky/gull0' : 'sky/gull1', gx, gy);
  }
}

// The far shore strip plus the lighthouse beam at dusk and night, and
// a distant sail crossing the bay on the tick.
function drawFarShore(ctx, state, mode) {
  const night = mode === 'night';
  blit(ctx, night ? 'sky/shore-night' : 'sky/shore-day', 0, 80);
  const duskish = night || mode === 'title' || mode === 'cover' || (mode === 'play' && dayProgress(state) > 0.72);
  if (duskish) {
    blit(ctx, 'fx/halo', 40, 69, { scale: 0.5, alpha: 0.6 });
    const sweep = Math.sin(state.tick * 0.008) * 0.5;
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = PAL.lampGlow;
    ctx.beginPath();
    ctx.moveTo(52, 81);
    ctx.lineTo(Math.round(52 + Math.cos(sweep - 0.09) * 120), Math.round(81 + Math.sin(sweep - 0.09) * 120));
    ctx.lineTo(Math.round(52 + Math.cos(sweep + 0.09) * 120), Math.round(81 + Math.sin(sweep + 0.09) * 120));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const bx = (((state.tick >> 3) % 460) + 460) % 460 - 30;
  blit(ctx, 'boat/far-sail', bx, 92);
}

function drawSeaBand(ctx, state, mode) {
  const bands = mode === 'night' ? WATER_BANDS.seaNight : WATER_BANDS.sea;
  bands.forEach((color, i) => {
    rect(ctx, 0, 104 + i * 15, 384, 16, color);
  });
  ctx.fillStyle = mode === 'night' ? 'rgba(239,230,207,0.22)' : 'rgba(255,243,196,0.5)';
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 61 + ((state.tick >> 3) * 3)) % 384;
    const y = 110 + (i % 5) * 7;
    ctx.fillRect(x, y, 9, 1);
  }
}

export function drawSky(ctx, state, mode) {
  drawSkyBands(ctx, state, mode);
  drawSunMoon(ctx, state, mode);
  drawClouds(ctx, state, mode);
  if (mode !== 'night') drawGulls(ctx, state);
  drawFarShore(ctx, state, mode);
  drawSeaBand(ctx, state, mode);
}

// Weather in the air, drawn over the stalls: layered fog banks at
// different depths, rain with splash rings, gale streaks. All offsets
// are integer functions of the tick.
export function drawWeatherEffects(ctx, state) {
  const weather = weatherOnDay(state, state.day);
  const t = state.tick;
  if (weather === 'FOG') {
    // Fog banks ride high and low; the hero band (y100-140, where
    // the stalls' signature props sit) stays nearly clear so fog
    // reads as atmosphere, not as a wash over the subject.
    const off = (t >> 2) % 60;
    ctx.fillStyle = 'rgba(226,232,228,0.3)';
    ctx.fillRect(-60 + off, 54, 220, 15);
    ctx.fillRect(180 - off, 84, 260, 13);
    ctx.fillStyle = 'rgba(226,232,228,0.1)';
    ctx.fillRect(-40 + off, 116, 300, 15);
    ctx.fillStyle = 'rgba(226,232,228,0.2)';
    ctx.fillRect(120 - off, 140, 280, 12);
    ctx.fillStyle = 'rgba(240,244,240,0.12)';
    ctx.fillRect(-80 + (off >> 1), 70, 200, 9);
    ctx.fillRect(220 - (off >> 1), 100, 220, 8);
  } else if (weather === 'RAIN') {
    ctx.fillStyle = 'rgba(207,227,238,0.75)';
    for (let i = 0; i < 52; i += 1) {
      const x = (i * 53 + t * 3) % 388;
      const y = 30 + ((i * 37 + t * 9) % 122);
      ctx.fillRect(x, y, 1, 6);
    }
    ctx.strokeStyle = 'rgba(207,227,238,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      const x = (i * 59 + ((t * 2) % 40)) % 384;
      const r = 2 + ((t + i * 13) % 9) * 0.5;
      ctx.beginPath();
      ctx.ellipse(x, 152 + (i % 3) * 4, r, Math.max(1, r * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (weather === 'GALE') {
    ctx.fillStyle = 'rgba(232,226,212,0.5)';
    for (let i = 0; i < 24; i += 1) {
      const x = (((i * 61 - t * 6) % 420) + 420) % 420 - 20;
      const y = 36 + ((i * 29) % 104);
      ctx.fillRect(x, y, 15, 2);
    }
  }
}
