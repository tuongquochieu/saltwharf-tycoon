// Light on the pier: halos around every lit lamp, warm pools spilled
// on the boards, reflections shimmering down the water, and a soft
// vignette that pulls the eye to the counters. All of it is radial
// gradients and additive discs - canvas 2D's cheap bloom - driven by
// state.tick so frozen posters stay honest frames.

import { PAL } from './drawPlaque.js';
import { glow } from './skyline.js';
import { isOpen } from './clerkShift.js';
import { isDusk } from './dayClock.js';
import { weatherOnDay } from './weatherDemand.js';

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// How lit the pier is: full at night, strong at dusk and in fog
// (when the lamps earn their keep), a whisper at noon.
export function lampLevel(state, mode) {
  if (mode === 'night') return 1;
  if (mode === 'title') return 0.55;
  if (isDusk(state)) return 0.85;
  const weather = weatherOnDay(state, state.day);
  if (weather === 'FOG') return 0.75;
  if (weather === 'RAIN' || weather === 'GALE') return 0.5;
  return 0.25;
}

export function lampHalo(ctx, x, y, r, level, warm) {
  if (level <= 0.02) return;
  const flicker = 0.92 + 0.08 * Math.sin(x * 1.7 + y * 2.3);
  const a = Math.min(1, level * flicker);
  glow(ctx, x, y, r, `rgba(255,214,120,${(0.5 * a).toFixed(3)})`, 'rgba(255,214,120,0)');
  disc(ctx, x, y, Math.max(1.6, r * 0.16), warm ? PAL.lampGlow : '#fff3c4');
}

// A pool of warm light where a lamp's glow lands on the boards.
export function lightPool(ctx, x, y, w, level) {
  if (level <= 0.02) return;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, w);
  g.addColorStop(0, `rgba(255,196,92,${(0.34 * level).toFixed(3)})`);
  g.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

// Reflections: each open stall throws a broken column of its accent
// colour down the water, and the lantern string doubles itself.
export function drawReflections(ctx, state, mode) {
  const level = lampLevel(state, mode);
  if (level < 0.2) return;
  for (const berth of state.berths) {
    if (!berth.stall || !isOpen(berth)) continue;
    const cx = berth.centerX;
    const color =
      berth.stall.good === 'noodle'
        ? `rgba(217,79,48,${(0.42 * level).toFixed(3)})`
        : berth.stall.good === 'coil'
          ? `rgba(228,212,176,${(0.4 * level).toFixed(3)})`
          : `rgba(255,201,84,${(0.48 * level).toFixed(3)})`;
    ctx.fillStyle = color;
    for (let i = 0; i < 9; i += 1) {
      const y = 170 + i * 7.5;
      const w = 20 - i * 1.5 + Math.sin(state.tick * 0.1 + i * 2.1 + cx) * 3;
      const drift = Math.sin(state.tick * 0.06 + i * 1.3) * 2;
      ctx.fillRect(cx - w / 2 + drift, y, Math.max(3, w), 2.4);
    }
  }
  // Lantern-string reflections: short warm dashes under each rope.
  ctx.fillStyle = `rgba(255,214,120,${(0.35 * level).toFixed(3)})`;
  for (let i = 0; i < 22; i += 1) {
    const x = 18 + i * 17 + Math.sin(state.tick * 0.08 + i * 2.4) * 2.4;
    const y = 176 + (i % 4) * 13;
    ctx.fillRect(x, y, 6, 2);
  }
}

// Water sparkle: pinpoints of sky-light dancing on the chop.
export function drawWaterSparkle(ctx, state, mode) {
  const night = mode === 'night';
  ctx.fillStyle = night ? 'rgba(191,230,234,0.35)' : 'rgba(255,246,216,0.55)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 47 + ((state.tick >> 2) * 2)) % 384;
    const y = 172 + ((i * 29) % 62);
    const tw = Math.sin(state.tick * 0.14 + i * 2.7);
    if (tw < 0.25) continue;
    ctx.fillRect(x, y, 3.4, 1.6);
  }
}

// A soft darkening at the frame edges plus a warm wash at dusk, so
// the counters sit in the brightest part of the picture.
export function drawGrade(ctx, state, mode) {
  const level = lampLevel(state, mode);
  if (mode !== 'night' && level > 0.4) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(255,196,140,0.10)';
    ctx.fillRect(0, 0, 384, 240);
    ctx.globalCompositeOperation = 'source-over';
  }
  const g = ctx.createRadialGradient(192, 118, 120, 192, 118, 265);
  g.addColorStop(0, 'rgba(8,12,24,0)');
  g.addColorStop(1, mode === 'night' ? 'rgba(4,8,18,0.42)' : 'rgba(10,16,30,0.26)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 384, 240);
}
