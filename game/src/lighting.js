// Light on the pier, all of it baked: halos and light pools are
// atlas sprites blitted with stepped alpha, reflections are snapped
// dashes of each stall's accent colour, and the vignette is a baked
// staircase of alpha rings. No live gradients, no blur, no shadow
// tricks - the same light lands on every frame and every backend.

import { blit, blitCentered, drawVignette } from './assets/atlas.js';
import { isOpen } from './clerkShift.js';
import { isDusk } from './dayClock.js';
import { weatherOnDay } from './weatherDemand.js';

// How lit the pier is: full at night, strong at dusk and in fog
// (when the lamps earn their keep), a whisper at noon. The cover is
// key art, so it always carries dusk-level lamplight.
export function lampLevel(state, mode) {
  if (mode === 'night') return 1;
  if (mode === 'title') return 0.55;
  if (mode === 'cover') return 0.9;
  if (isDusk(state)) return 0.85;
  const weather = weatherOnDay(state, state.day);
  if (weather === 'FOG') return 0.75;
  if (weather === 'RAIN' || weather === 'GALE') return 0.5;
  return 0.25;
}

export function lampHalo(ctx, x, y, r, level) {
  if (level <= 0.02) return;
  const flicker = 0.92 + 0.08 * Math.sin(x * 1.7 + y * 2.3);
  blitCentered(ctx, 'fx/halo', Math.round(x), Math.round(y), { scale: (r * 2) / 48, alpha: Math.min(1, level * flicker) * 0.95 });
}

// A pool of warm light where a lamp's glow lands on the boards.
export function lightPool(ctx, x, y, w, level) {
  if (level <= 0.02) return;
  blitCentered(ctx, 'fx/pool', Math.round(x), Math.round(y), { scale: w / 32, alpha: Math.min(1, level) });
}

// Reflections: each open stall throws a broken column of its accent
// colour down the water, and the lantern strings double themselves.
// Every dash is snapped to whole pixels and drifts on the tick.
export function drawReflections(ctx, state, mode) {
  const level = lampLevel(state, mode);
  if (level < 0.2) return;
  for (const berth of state.berths) {
    if (!berth.stall || !isOpen(berth)) continue;
    const cx = berth.centerX;
    const color =
      berth.stall.good === 'noodle'
        ? `rgba(217,79,48,${(0.42 * level).toFixed(2)})`
        : berth.stall.good === 'coil'
          ? `rgba(228,212,176,${(0.4 * level).toFixed(2)})`
          : `rgba(255,201,84,${(0.48 * level).toFixed(2)})`;
    ctx.fillStyle = color;
    for (let i = 0; i < 9; i += 1) {
      const y = 170 + i * 8;
      const w = Math.max(3, Math.round(20 - i * 1.5 + Math.sin(state.tick * 0.1 + i * 2.1 + cx) * 3));
      const drift = Math.round(Math.sin(state.tick * 0.06 + i * 1.3) * 2);
      ctx.fillRect(Math.round(cx - w / 2 + drift), y, w, 2);
    }
  }
  ctx.fillStyle = `rgba(255,214,120,${(0.35 * level).toFixed(2)})`;
  for (let i = 0; i < 22; i += 1) {
    const x = Math.round(18 + i * 17 + Math.sin(state.tick * 0.08 + i * 2.4) * 2);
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
    ctx.fillRect(x, y, 3, 2);
  }
}

// The frame's edge shade: baked vignette, stronger at night so the
// counters sit in the brightest part of the picture.
export function drawGrade(ctx, state, mode) {
  drawVignette(ctx, mode === 'night' ? 0.9 : 0.55);
}
