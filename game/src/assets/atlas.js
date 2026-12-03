// The boot atlas: every sprite, icon and panel tile painted once
// into a single offscreen canvas before the first frame, then blitted
// for the rest of the run. Baking is synchronous and pure (fixed
// palette, integer coordinates, no clocks in the painters), so the
// atlas is identical on every boot. The renderer speaks only this
// API: blit, blitScaled and panel slices - world code never paints
// a sprite with loose rectangles again.

import {
  paintLampStall, paintNoodleStall, paintNetStall, paintShutter,
  paintHalo, paintPool, paintShadow, paintCoin, paintCoinSpark, paintSteam,
  paintLocal, paintStroller, paintTourist, paintClerk, paintClerk2,
  paintCrate, paintCrateSm, paintBarrel, paintBasket, paintCart,
  paintCoilLg, paintRopePile,
  paintPost, paintPiling, paintFlag, paintLantern,
  paintSailLg, paintSailSm, paintNearBoat, paintSkiff, paintBuoy, paintFarSail,
  paintCloud, paintCloudSm, paintSun, paintMoon, paintGull, paintShore,
  paintDeck, paintPanel, paintBubble, paintIcon,
} from './sprites.js';
import { PAL } from '../palette.js';

const SCALE = 2; // device pixels per logical pixel (768x480 backing)
const ATLAS_W = 1024;
const ATLAS_H = 1024;
const GUTTER = 2;

// [name, logical width, logical height, painter]
const FRAMES = [
  ['stall/lamp', 92, 96, paintLampStall],
  ['stall/noodle', 100, 92, paintNoodleStall],
  ['stall/net', 100, 96, paintNetStall],
  ['stall/shutter', 100, 66, paintShutter],
  ['fx/halo', 48, 48, paintHalo],
  ['fx/pool', 64, 16, paintPool],
  ['fx/shadow', 16, 5, paintShadow],
  ['fx/coin', 12, 12, paintCoin],
  ['fx/coin-spark', 12, 12, paintCoinSpark],
  ['fx/steam0', 14, 18, (c) => paintSteam(c, 0)],
  ['fx/steam1', 14, 18, (c) => paintSteam(c, 1)],
  ['fx/steam2', 14, 18, (c) => paintSteam(c, 2)],
  ['person/local-0', 16, 36, (c) => paintLocal(c, 0)],
  ['person/local-1', 16, 36, (c) => paintLocal(c, 1)],
  ['person/local-2', 16, 36, (c) => paintLocal(c, 2)],
  ['person/stroller-0', 16, 36, (c) => paintStroller(c, 0)],
  ['person/stroller-1', 16, 36, (c) => paintStroller(c, 1)],
  ['person/stroller-2', 16, 36, (c) => paintStroller(c, 2)],
  ['person/tourist-0', 16, 36, (c) => paintTourist(c, 0)],
  ['person/tourist-1', 16, 36, (c) => paintTourist(c, 1)],
  ['person/tourist-2', 16, 36, (c) => paintTourist(c, 2)],
  ['person/clerk-0', 16, 32, (c) => paintClerk(c, 0)],
  ['person/clerk-1', 16, 32, (c) => paintClerk(c, 1)],
  ['person/clerk2-0', 16, 32, (c) => paintClerk2(c, 0)],
  ['person/clerk2-1', 16, 32, (c) => paintClerk2(c, 1)],
  ['prop/crate', 14, 13, paintCrate],
  ['prop/crate-sm', 11, 10, paintCrateSm],
  ['prop/barrel', 12, 13, paintBarrel],
  ['prop/basket-lamp', 15, 12, (c) => paintBasket(c, 'lamp')],
  ['prop/basket-noodle', 15, 12, (c) => paintBasket(c, 'noodle')],
  ['prop/basket-coil', 15, 12, (c) => paintBasket(c, 'coil')],
  ['prop/cart', 28, 24, paintCart],
  ['prop/coil-lg', 22, 22, paintCoilLg],
  ['prop/rope-pile', 18, 10, paintRopePile],
  ['prop/post', 10, 104, paintPost],
  ['prop/piling', 10, 76, paintPiling],
  ['prop/flag0', 8, 8, (c) => paintFlag(c, '#d94f30')],
  ['prop/flag1', 8, 8, (c) => paintFlag(c, '#f0c14a')],
  ['prop/flag2', 8, 8, (c) => paintFlag(c, '#2fa8a0')],
  ['prop/flag3', 8, 8, (c) => paintFlag(c, '#e4d4b0')],
  ['prop/flag4', 8, 8, (c) => paintFlag(c, '#9a5fb0')],
  ['prop/lantern-a', 7, 10, (c) => paintLantern(c, '#f6d67c')],
  ['prop/lantern-b', 7, 10, (c) => paintLantern(c, '#f0c14a')],
  ['prop/lantern-red', 7, 10, (c) => paintLantern(c, '#d94f30')],
  ['boat/sail-lg', 88, 46, paintSailLg],
  ['boat/sail-sm', 62, 34, paintSailSm],
  ['boat/near', 124, 40, paintNearBoat],
  ['boat/skiff', 58, 26, paintSkiff],
  ['boat/buoy', 14, 20, paintBuoy],
  ['boat/far-sail', 14, 12, paintFarSail],
  ['sky/cloud-a', 72, 16, (c) => paintCloud(c, false)],
  ['sky/cloud-b', 52, 13, (c) => paintCloudSm(c, false)],
  ['sky/cloud-dark-a', 72, 16, (c) => paintCloud(c, true)],
  ['sky/cloud-dark-b', 52, 13, (c) => paintCloudSm(c, true)],
  ['sky/sun', 28, 28, paintSun],
  ['sky/moon', 24, 24, paintMoon],
  ['sky/gull0', 12, 7, (c) => paintGull(c, 0)],
  ['sky/gull1', 12, 7, (c) => paintGull(c, 1)],
  ['sky/shore-day', 384, 24, (c) => paintShore(c, false)],
  ['sky/shore-night', 384, 24, (c) => paintShore(c, true)],
  ['deck/strip', 384, 20, paintDeck],
  ['ui/panel-ink', 24, 24, (c) => paintPanel(c, 'ink')],
  ['ui/panel-wood', 24, 24, (c) => paintPanel(c, 'wood')],
  ['ui/panel-brass', 24, 24, (c) => paintPanel(c, 'brass')],
  ['ui/panel-paper', 24, 24, (c) => paintPanel(c, 'paper')],
  ['ui/bubble', 20, 18, paintBubble],
];

const ICONS = ['coin', 'cal', 'fog', 'rain', 'sun', 'gale', 'lamp', 'noodle', 'coil', 'clerk', 'crate', 'arrow-up', 'arrow-down', 'arrow-flat', 'pause', 'play', 'snd', 'mute', 'check', 'cross', 'star'];
for (const name of ICONS) {
  FRAMES.push(['ui/icon-' + name, 8, 8, (c) => paintIcon(c, name)]);
}

const manifest = new Map();
let atlasCanvas = null;
let vignetteCanvas = null;
export let atlasBakeMs = 0;
export let atlasFrameCount = 0;

function bake() {
  const started = performance.now();
  atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = ATLAS_W;
  atlasCanvas.height = ATLAS_H;
  const c = atlasCanvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  // Shelf packing: frames left to right, new shelf when the row fills.
  let x = GUTTER;
  let y = GUTTER;
  let shelfH = 0;
  for (const [name, w, h, painter] of FRAMES) {
    const dw = w * SCALE;
    const dh = h * SCALE;
    if (x + dw + GUTTER > ATLAS_W) {
      x = GUTTER;
      y += shelfH + GUTTER;
      shelfH = 0;
    }
    c.save();
    c.translate(x, y);
    c.scale(SCALE, SCALE);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    painter(c);
    c.restore();
    manifest.set(name, { x, y, w: dw, h: dh, lw: w, lh: h });
    x += dw + GUTTER;
    shelfH = Math.max(shelfH, dh);
  }
  atlasFrameCount = manifest.size;
  // The vignette is baked at backing resolution with stepped alpha
  // rings: a soft edge made of exact rectangles, identical per frame.
  vignetteCanvas = document.createElement('canvas');
  vignetteCanvas.width = 384 * SCALE;
  vignetteCanvas.height = 240 * SCALE;
  const v = vignetteCanvas.getContext('2d');
  // Fill dark, then carve the middle back out with stepped ellipses:
  // corners keep the full shade, the centre clears completely, and
  // the falloff between is a staircase of exact alpha steps.
  v.fillStyle = 'rgba(8,12,24,0.36)';
  v.fillRect(0, 0, 768, 480);
  v.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 12; i += 1) {
    const t = i / 12;
    v.fillStyle = 'rgba(0,0,0,0.16)';
    v.beginPath();
    v.ellipse(384, 236, 120 + t * 262, 74 + t * 168, 0, 0, Math.PI * 2);
    v.fill();
  }
  v.globalCompositeOperation = 'source-over';
  atlasBakeMs = Math.round(performance.now() - started);
}

bake();

export function frameOf(name) {
  return manifest.get(name);
}

function steppedAlpha(a) {
  return Math.max(0, Math.min(1, Math.round(a * 20) / 20));
}

// Blit a frame at logical (x, y). opts: scale (integer multiple of
// the baked size), alpha, flip (horizontal mirror).
export function blit(ctx, name, x, y, opts = {}) {
  const f = manifest.get(name);
  if (!f) return;
  const s = opts.scale || 1;
  const w = f.lw * s;
  const h = f.lh * s;
  const dx = Math.round(x);
  const dy = Math.round(y);
  if (opts.alpha !== undefined) ctx.globalAlpha = steppedAlpha(opts.alpha);
  if (opts.flip) {
    ctx.save();
    ctx.translate(dx + w, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(atlasCanvas, f.x, f.y, f.w, f.h, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(atlasCanvas, f.x, f.y, f.w, f.h, dx, dy, w, h);
  }
  if (opts.alpha !== undefined) ctx.globalAlpha = 1;
}

export function blitCentered(ctx, name, cx, cy, opts = {}) {
  const f = manifest.get(name);
  if (!f) return;
  const s = opts.scale || 1;
  blit(ctx, name, cx - (f.lw * s) / 2, cy - (f.lh * s) / 2, opts);
}

// Blit a sub-rectangle of a frame (9-slice panels slice their source
// this way). Source coords are logical within the frame.
export function blitSlice(ctx, name, sx, sy, sw, sh, dx, dy, dw, dh) {
  const f = manifest.get(name);
  if (!f) return;
  ctx.drawImage(
    atlasCanvas,
    f.x + sx * SCALE, f.y + sy * SCALE, sw * SCALE, sh * SCALE,
    Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh),
  );
}

export function drawVignette(ctx, alpha) {
  ctx.globalAlpha = steppedAlpha(alpha);
  ctx.drawImage(vignetteCanvas, 0, 0, 384, 240);
  ctx.globalAlpha = 1;
}

// A snapped rectangle: the only loose-rectangle primitive the UI kit
// and weather effects are allowed, always on whole pixels.
export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export { PAL };
