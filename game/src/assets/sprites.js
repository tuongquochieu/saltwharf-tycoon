// Sprite painters: every stall, customer, boat, icon and panel tile
// on the pier is drawn here once, in code, into the boot atlas.
// Painters are pure functions of the fixed palette - integer
// coordinates, no clocks, no random draws - so the atlas is the same
// on every boot and the renderer only ever blits. Each painter draws
// its sprite at the origin in logical pixels; the atlas baker scales
// 2x into device pixels. Silhouette first: each stall and each crowd
// segment must read with its label covered.

import { PAL } from '../palette.js';

function R(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function D(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function E(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function P(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function L(ctx, x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w || 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// A striped awning with a scalloped valance: the stall's roofline.
function awning(ctx, x, y, w, colorA, colorB) {
  P(ctx, [[x, y + 12], [x + w, y + 12], [x + w - 8, y], [x + 8, y]], colorA);
  const stripes = 6;
  for (let i = 0; i < stripes; i += 2) {
    const sx = x + (i / stripes) * w;
    P(ctx, [[sx + 2, y + 12], [sx + w / stripes, y + 12], [sx + w / stripes - 2, y + 1], [sx + 4, y + 1]], colorB);
  }
  ctx.fillStyle = colorA;
  for (let vx = x + 1; vx < x + w - 2; vx += 7) {
    ctx.beginPath();
    ctx.arc(vx + 3, y + 12, 3.2, 0, Math.PI);
    ctx.fill();
  }
  R(ctx, x, y + 11, w, 2, PAL.inkSoft);
}

// Warm stall interior: three flat bands plus a baked pool of lamplight
// (stepped alpha ellipses, never a live gradient).
function interior(ctx, x, y, w, h) {
  R(ctx, x, y, w, h, '#241a12');
  R(ctx, x, y, w, Math.round(h * 0.4), '#33241a');
  R(ctx, x, y + Math.round(h * 0.4), w, Math.round(h * 0.3), '#2c1e14');
  E(ctx, x + w / 2, y + h * 0.52, w * 0.42, h * 0.3, 'rgba(255,196,92,0.16)');
  E(ctx, x + w / 2, y + h * 0.52, w * 0.28, h * 0.2, 'rgba(255,196,92,0.16)');
  R(ctx, x, y, w, 2, PAL.ink);
}

// One hanging lamp: cord, cap, glowing body, bright core.
function hangingLamp(ctx, x, y, body) {
  L(ctx, x, y - 6, x, y, PAL.ropeDim, 1);
  R(ctx, x - 3, y - 1, 6, 2, PAL.inkSoft);
  R(ctx, x - 2.4, y + 1, 4.8, 6, body);
  R(ctx, x - 0.9, y + 2.4, 1.8, 3.4, PAL.lampCore);
  R(ctx, x - 2.8, y + 7, 5.6, 1.4, PAL.inkSoft);
}

// Lamp kiosk, 92x96, blitted at (berth centre - 46, 56). A tall mast
// with three lanterns gives it the pier's tallest silhouette; the
// window row of five lamps is its trade mark.
export function paintLampStall(ctx) {
  // Mast and its lantern cluster.
  R(ctx, 5, 6, 3.4, 90, PAL.boardDark);
  R(ctx, 5, 6, 1.4, 90, PAL.boardLight);
  R(ctx, 1, 9, 16, 2.6, PAL.boardDark);
  hangingLamp(ctx, 4, 15, PAL.lampGlow);
  hangingLamp(ctx, 12, 19, PAL.brassLight);
  hangingLamp(ctx, 5, 27, PAL.lampGlow);
  D(ctx, 6.7, 5, 2.4, PAL.brassDark);
  // Awning and walls.
  awning(ctx, 14, 24, 76, PAL.teal, PAL.paper);
  R(ctx, 18, 40, 68, 56, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = 26; x < 86; x += 9) ctx.fillRect(x, 40, 1, 56);
  R(ctx, 18, 40, 68, 3, PAL.boardLight);
  R(ctx, 18, 93, 68, 3, PAL.boardDark);
  // Window with its row of lamps.
  interior(ctx, 24, 46, 56, 32);
  for (let i = 0; i < 5; i += 1) {
    hangingLamp(ctx, 31 + i * 10.5, 54 + (i % 2) * 3, PAL.lampGlow);
  }
  R(ctx, 24, 74, 56, 2, PAL.boardDark);
  // Counter and front.
  R(ctx, 14, 78, 76, 4, PAL.boardLight);
  R(ctx, 14, 78, 76, 1.4, PAL.boardPale);
  R(ctx, 18, 82, 68, 14, PAL.boardDark);
  L(ctx, 18, 89, 86, 89, PAL.inkSoft, 1.2);
  // A crate of spare lamps at the side.
  R(ctx, 79, 84, 12, 12, PAL.boardLight);
  R(ctx, 79, 84, 12, 2, PAL.boardDark);
  D(ctx, 83, 82.6, 2.2, PAL.lampGlow);
  D(ctx, 88, 82.6, 2.2, PAL.brassLight);
}

// Noodle barge, 100x92, blitted at (centre - 50, 60). A hull, a cabin
// and a chimney: the steam column (separate blits) is its silhouette.
export function paintNoodleStall(ctx) {
  // Chimney with a soot cap.
  R(ctx, 70, 20, 8, 16, PAL.inkSoft);
  R(ctx, 68, 17, 12, 4, PAL.boardDark);
  R(ctx, 71.4, 20, 2, 16, PAL.board);
  // Cabin and awning.
  R(ctx, 10, 46, 80, 34, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = 19; x < 90; x += 10) ctx.fillRect(x, 46, 1, 34);
  awning(ctx, 6, 34, 88, PAL.noodleRed, PAL.paper);
  // Window: the big pot and a stack of bowls.
  interior(ctx, 16, 50, 68, 26);
  D(ctx, 33, 70, 9.4, '#3a3f44');
  D(ctx, 33, 67.6, 7.4, PAL.paper);
  D(ctx, 33, 66.8, 4.8, '#f7e8c8');
  R(ctx, 24, 72, 18, 3, '#2c3034');
  for (let i = 0; i < 3; i += 1) {
    R(ctx, 58 + i * 9, 68, 7, 2.2, PAL.noodleRed);
    R(ctx, 59 + i * 9, 70.2, 5, 1.6, PAL.noodleDark);
  }
  hangingLamp(ctx, 70, 56, PAL.noodleRed);
  hangingLamp(ctx, 79, 56, PAL.noodleRed);
  // Counter, then the hull it floats on.
  R(ctx, 6, 76, 88, 4, PAL.boardLight);
  R(ctx, 6, 76, 88, 1.4, PAL.boardPale);
  P(ctx, [[2, 80], [98, 80], [88, 92], [12, 92]], PAL.boardDark);
  R(ctx, 2, 80, 96, 2.6, PAL.boardLight);
  L(ctx, 14, 88, 86, 88, PAL.inkSoft, 1.4);
}

// Net loft, 100x96, blitted at (centre - 50, 56). An A-frame with a
// drying net and rope reels: the only stall with sky through it.
export function paintNetStall(ctx) {
  L(ctx, 8, 96, 50, 6, PAL.boardDark, 5);
  L(ctx, 92, 96, 50, 6, PAL.boardDark, 5);
  L(ctx, 8, 96, 50, 6, PAL.boardLight, 1.6);
  L(ctx, 24, 34, 76, 34, PAL.boardDark, 4);
  L(ctx, 17, 58, 83, 58, PAL.boardDark, 3);
  D(ctx, 50, 5, 3, PAL.brassDark);
  // The drying net: diamond mesh on the right slope.
  ctx.strokeStyle = 'rgba(228,212,176,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    L(ctx, 54 + i * 5, 14 + i * 4, 70 + i * 3.4, 52 + i * 1.6, 'rgba(228,212,176,0.55)', 1);
    L(ctx, 56 + i * 5, 32 + i * 5, 76 + i * 2.4, 18 + i * 5, 'rgba(228,212,176,0.55)', 1);
  }
  // Rope reels hanging from the crossbars.
  for (const [rx, ry] of [[30, 48], [45, 54], [62, 48], [74, 56]]) {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, ry, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.stroke();
    L(ctx, rx, 34, rx, ry - 6, PAL.ropeDim, 1.2);
  }
  // Counter crate with a coiled rope on top.
  R(ctx, 22, 78, 56, 18, PAL.board);
  R(ctx, 22, 78, 56, 3, PAL.boardLight);
  L(ctx, 22, 87, 78, 87, PAL.boardDark, 1.4);
  ctx.strokeStyle = PAL.rope;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(66, 76, 4.6, 0, Math.PI * 2);
  ctx.stroke();
}

// The CLOSED shutter, 100x66: slats and a frame, blitted over a
// stall's front when nobody is behind the counter.
export function paintShutter(ctx) {
  R(ctx, 0, 0, 100, 66, PAL.shutter);
  ctx.fillStyle = PAL.inkSoft;
  for (let y = 5; y < 66; y += 6) ctx.fillRect(0, y, 100, 1.6);
  R(ctx, 0, 0, 100, 3, PAL.ink);
  R(ctx, 0, 63, 100, 3, PAL.ink);
  R(ctx, 0, 0, 3, 66, PAL.inkSoft);
  R(ctx, 97, 0, 3, 66, PAL.inkSoft);
  R(ctx, 4, 3, 92, 1.4, 'rgba(255,246,216,0.18)');
}

// Stepped halo: concentric discs of warm alpha, baked once. The
// renderer blits it at any radius with a stepped alpha of its own.
export function paintHalo(ctx) {
  const steps = [0.05, 0.07, 0.09, 0.12, 0.16, 0.22];
  steps.forEach((a, i) => {
    D(ctx, 24, 24, 24 - i * 3.4, `rgba(255,214,120,${a})`);
  });
  D(ctx, 24, 24, 3.4, 'rgba(255,233,163,0.5)');
}

// A pool of lamplight on the boards: stepped ellipses.
export function paintPool(ctx) {
  E(ctx, 32, 8, 31, 7.4, 'rgba(255,196,92,0.10)');
  E(ctx, 32, 8, 23, 5.4, 'rgba(255,196,92,0.13)');
  E(ctx, 32, 8, 14, 3.4, 'rgba(255,214,120,0.16)');
}

// Contact shadow: the dark ellipse that grounds every sprite.
export function paintShadow(ctx) {
  E(ctx, 8, 2.6, 7.6, 2.2, 'rgba(18,13,9,0.32)');
}

// A brass coin with its dollar struck in, 12x12.
export function paintCoin(ctx) {
  D(ctx, 6, 6, 5.6, PAL.brassDark);
  D(ctx, 6, 6, 4.4, PAL.brassLight);
  R(ctx, 5.2, 3.2, 1.6, 5.6, PAL.brassDark);
  R(ctx, 3.8, 4, 4.4, 1.4, PAL.brassDark);
  R(ctx, 3.8, 6.6, 4.4, 1.4, PAL.brassDark);
  R(ctx, 2.6, 2.6, 2, 2, PAL.lampCore);
}

export function paintCoinSpark(ctx) {
  paintCoin(ctx);
  L(ctx, 0.6, 6, 11.4, 6, 'rgba(255,246,216,0.9)', 1.1);
  L(ctx, 6, 0.6, 6, 11.4, 'rgba(255,246,216,0.9)', 1.1);
}

// Steam wisps, three rising frames, 14x18.
export function paintSteam(ctx, frame) {
  const puffs = [
    [[7, 14, 3.4], [5, 9, 2.6], [8, 5, 2]],
    [[6, 13, 3], [8, 8, 2.6], [6, 4, 1.8]],
    [[8, 14, 3.2], [6, 9.4, 2.4], [9, 5, 1.7]],
  ][frame];
  puffs.forEach(([x, y, r], i) => {
    E(ctx, x, y, r, r * 1.3, `rgba(255,250,238,${0.75 - i * 0.18})`);
  });
}

// People. One painter per crowd segment and clerk, three frames each
// (walk A, walk B, serve/stand). Segment reads by silhouette: locals
// short and capped, strollers tall and bare-headed with a satchel,
// tourists wide-brimmed with a camera. Sprite box 16x36, feet at 36.
function personBase(ctx, frame, coat, coatHi, legSpread) {
  const legA = frame === 0 ? legSpread : 0;
  const legB = frame === 1 ? legSpread : 0;
  R(ctx, 3.4, 27 + legA * 0.4, 3.4, 9 - legA * 0.4, PAL.inkSoft);
  R(ctx, 9.2, 27 + legB * 0.4, 3.4, 9 - legB * 0.4, PAL.inkSoft);
  R(ctx, 2.6, 34.6 + legA * 0.4, 4.6, 1.6, PAL.ink);
  R(ctx, 8.8, 34.6 + legB * 0.4, 4.6, 1.6, PAL.ink);
  R(ctx, 2.4, 12, 11.2, 16, coat);
  R(ctx, 2.4, 12, 3, 16, coatHi);
  R(ctx, 2.4, 23, 11.2, 2.2, PAL.inkSoft);
  if (frame === 2) {
    R(ctx, 12.4, 15, 3.6, 2.6, PAL.skin);
  } else {
    R(ctx, 12.4, 17, 3, 2.4, PAL.skin);
  }
  D(ctx, 8, 8, 4.4, PAL.skin);
}

export function paintLocal(ctx, frame) {
  personBase(ctx, frame, '#3f6d78', 'rgba(255,246,216,0.25)', 2.6);
  // Flat cap and a scarf: the wharf regular.
  R(ctx, 3.6, 2.6, 8.8, 3.2, PAL.brassDark);
  R(ctx, 10.4, 4.6, 4.6, 1.6, PAL.brassDark);
  R(ctx, 4.6, 11.4, 6.8, 2, PAL.noodleRed);
}

export function paintStroller(ctx, frame) {
  personBase(ctx, frame, '#a87347', 'rgba(255,246,216,0.25)', 3);
  // Bare hair and a satchel on the hip.
  ctx.fillStyle = PAL.inkSoft;
  ctx.beginPath();
  ctx.arc(8, 7.4, 4.4, Math.PI, Math.PI * 2);
  ctx.fill();
  R(ctx, 0.6, 20, 4.4, 5.4, PAL.boardDark);
  R(ctx, 0.6, 20, 4.4, 1.6, PAL.boardLight);
  L(ctx, 3, 20, 8, 13, PAL.boardDark, 1.2);
}

export function paintTourist(ctx, frame) {
  personBase(ctx, frame, '#6e4a6e', 'rgba(255,246,216,0.25)', 2.4);
  // Wide brim and a camera on a strap.
  R(ctx, 1.4, 4.6, 13.2, 2, PAL.boardDark);
  R(ctx, 4.6, 1.2, 6.8, 3.6, PAL.boardDark);
  R(ctx, 5.4, 16, 5.4, 4, PAL.inkSoft);
  D(ctx, 8, 18, 1.4, PAL.waterPale);
  L(ctx, 5.4, 16, 8, 11.6, PAL.inkSoft, 1);
}

// Clerks, 16x32, feet at 32. The first clerk wears paper and red;
// the second clerk (behind the upgrade) wears teal. Frame 1 serves.
function clerkBase(ctx, frame, shirt, band) {
  R(ctx, 3.4, 24, 3.4, 8, PAL.inkSoft);
  R(ctx, 9.2, 24, 3.4, 8, PAL.inkSoft);
  R(ctx, 2.4, 10, 11.2, 15, shirt);
  R(ctx, 2.4, 10, 11.2, 3, band);
  R(ctx, 2.4, 10, 3, 15, 'rgba(255,246,216,0.3)');
  if (frame === 1) {
    R(ctx, 12.6, 13, 3.6, 2.6, PAL.skin);
  } else {
    R(ctx, 12.6, 15.4, 3, 2.4, PAL.skin);
  }
  D(ctx, 8, 6.6, 4.4, PAL.skin);
  R(ctx, 3.4, 1.4, 9.2, 3, PAL.brassLight);
  R(ctx, 3.4, 4, 9.2, 1.2, PAL.brassDark);
}

export function paintClerk(ctx, frame) {
  clerkBase(ctx, frame, PAL.paper, PAL.noodleRed);
}

export function paintClerk2(ctx, frame) {
  clerkBase(ctx, frame, PAL.waterLight, PAL.tealDark);
}

// Pier furniture: crates, barrels, baskets, the handcart, posts and
// pilings. Static clutter, blitted wherever the wharf needs weight.
export function paintCrate(ctx) {
  R(ctx, 0, 0, 14, 13, PAL.boardLight);
  R(ctx, 0, 0, 14, 2, PAL.boardDark);
  R(ctx, 0, 11, 14, 2, PAL.boardDark);
  L(ctx, 0, 0, 14, 13, PAL.boardDark, 1.2);
  L(ctx, 14, 0, 0, 13, PAL.boardDark, 1.2);
}

export function paintCrateSm(ctx) {
  R(ctx, 0, 0, 11, 10, PAL.board);
  R(ctx, 0, 0, 11, 1.8, PAL.boardDark);
  R(ctx, 0, 8.2, 11, 1.8, PAL.boardDark);
  L(ctx, 0, 0, 11, 10, PAL.boardDark, 1.1);
  L(ctx, 11, 0, 0, 10, PAL.boardDark, 1.1);
}

export function paintBarrel(ctx) {
  D(ctx, 6, 6.6, 5.8, PAL.boardDark);
  R(ctx, 0.4, 3.6, 11.2, 1.8, PAL.brassDark);
  R(ctx, 0.4, 8.6, 11.2, 1.8, PAL.brassDark);
  D(ctx, 4.2, 4.8, 1.7, 'rgba(255,246,216,0.35)');
}

export function paintBasket(ctx, good) {
  P(ctx, [[1, 3], [14, 3], [11.4, 11], [3.6, 11]], PAL.boardDark);
  R(ctx, 0, 1.4, 15, 2.2, PAL.boardLight);
  if (good === 'lamp') {
    D(ctx, 4.6, 0.6, 2.3, PAL.lampGlow);
    D(ctx, 9.8, 0.6, 2.3, PAL.brassLight);
  } else if (good === 'noodle') {
    D(ctx, 7.4, 0.8, 3.2, PAL.paper);
    R(ctx, 4, -0.4, 1.3, 3, PAL.paper);
    R(ctx, 10.4, -0.4, 1.3, 3, PAL.paper);
  } else {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(7.4, 0.8, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function paintCart(ctx) {
  R(ctx, 4, 4, 18, 11, PAL.board);
  R(ctx, 4, 4, 18, 2.4, PAL.boardLight);
  R(ctx, 2, 15, 24, 3, PAL.boardDark);
  D(ctx, 7, 20, 3.2, PAL.inkSoft);
  D(ctx, 21, 20, 3.2, PAL.inkSoft);
  L(ctx, 2, 16, -4, 21, PAL.boardDark, 2);
  R(ctx, 8, 0, 9, 5, PAL.boardLight);
}

// A pier post with a lamp on top, 10x104: carries the bunting and
// the lantern strings from the sky down to the boards.
export function paintPost(ctx) {
  R(ctx, 3, 8, 4.4, 96, PAL.boardDark);
  R(ctx, 3, 8, 1.6, 96, PAL.boardLight);
  R(ctx, 1, 100, 8.4, 4, PAL.inkSoft);
  D(ctx, 5.2, 5, 3.2, PAL.brassDark);
  R(ctx, 3.4, 3.4, 3.6, 3.6, PAL.lampGlow);
}

export function paintPiling(ctx) {
  R(ctx, 1.4, 0, 7, 76, PAL.inkSoft);
  R(ctx, 1.4, 0, 2.2, 76, PAL.boardDark);
  R(ctx, 0.4, 4, 9, 3, 'rgba(127,200,214,0.35)');
  R(ctx, 0.4, 40, 9, 2, 'rgba(127,200,214,0.2)');
}

// Bunting flags and string lanterns.
export function paintFlag(ctx, color) {
  P(ctx, [[0.4, 0], [7.6, 0], [4, 7.4]], color);
  R(ctx, 0.4, 0, 7.2, 1.2, 'rgba(255,246,216,0.3)');
}

export function paintLantern(ctx, body) {
  R(ctx, 3.2, 0, 0.8, 2.6, PAL.inkSoft);
  R(ctx, 1, 2.2, 5.2, 1.4, PAL.inkSoft);
  E(ctx, 3.6, 5.6, 2.9, 3.2, body);
  R(ctx, 2.8, 3.8, 1.6, 3.4, PAL.lampCore);
  R(ctx, 1.4, 8.4, 4.4, 1.2, PAL.inkSoft);
}

// Boats. The near boat is foreground: big, cropped by the frame edge,
// with its own lantern - the depth layer closest to the viewer.
export function paintSailLg(ctx) {
  L(ctx, 40, 2, 40, 30, PAL.boardDark, 3);
  P(ctx, [[43, 4], [43, 27], [62, 27]], PAL.rope);
  P(ctx, [[37, 8], [37, 27], [24, 27]], '#d9c9a3');
  P(ctx, [[4, 28], [84, 28], [72, 42], [16, 42]], PAL.boardDark);
  R(ctx, 4, 28, 80, 3, PAL.boardLight);
  R(ctx, 20, 20, 13, 8, PAL.board);
  R(ctx, 34, 18, 10, 10, PAL.boardLight);
  D(ctx, 66, 24, 4.4, PAL.noodleRed);
  D(ctx, 66, 24, 2.4, PAL.paper);
  hangingLamp(ctx, 40, 10, PAL.lampGlow);
}

export function paintSailSm(ctx) {
  L(ctx, 28, 2, 28, 22, PAL.boardDark, 2.4);
  P(ctx, [[30.4, 4], [30.4, 20], [44, 20]], '#f2e3c2');
  P(ctx, [[25.6, 7], [25.6, 20], [16, 20]], PAL.rope);
  P(ctx, [[2, 21], [60, 21], [50, 32], [12, 32]], PAL.boardDark);
  R(ctx, 2, 21, 58, 2.4, PAL.boardLight);
  D(ctx, 48, 17.4, 3.2, PAL.noodleRed);
  D(ctx, 48, 17.4, 1.7, PAL.paper);
}

export function paintNearBoat(ctx) {
  P(ctx, [[0, 16], [124, 16], [104, 38], [18, 38]], '#2c1e14');
  R(ctx, 0, 16, 124, 3.4, PAL.boardDark);
  R(ctx, 30, 6, 22, 10, PAL.boardDark);
  R(ctx, 30, 6, 22, 2, PAL.board);
  L(ctx, 86, 0, 86, 18, PAL.inkSoft, 3);
  hangingLamp(ctx, 86, 6, PAL.lampGlow);
  D(ctx, 60, 11, 4.6, PAL.boardDark);
  R(ctx, 55, 8.6, 10, 1.8, PAL.brassDark);
}

export function paintBuoy(ctx) {
  D(ctx, 7, 12, 6, PAL.boardDark);
  R(ctx, 1, 9.4, 12, 2, PAL.brassDark);
  R(ctx, 1, 14.4, 12, 2, PAL.brassDark);
  R(ctx, 6.2, 3, 1.6, 5, PAL.inkSoft);
  D(ctx, 7, 2.6, 2.6, PAL.noodleRed);
}

export function paintFarSail(ctx) {
  P(ctx, [[6, 1], [6, 10], [12, 10]], PAL.paper);
  P(ctx, [[4.6, 3], [4.6, 10], [1, 10]], '#d9c9a3');
  R(ctx, 0, 10, 13, 2, PAL.boardDark);
}

// Sky furniture: clouds, sun, moon, gulls and the far shore strip.
export function paintCloud(ctx, dark) {
  const base = dark ? 'rgba(30,42,58,0.6)' : 'rgba(255,250,238,0.8)';
  const shade = dark ? 'rgba(18,28,42,0.55)' : 'rgba(214,196,170,0.55)';
  E(ctx, 36, 10, 34, 6, shade);
  E(ctx, 36, 7.4, 34, 5.6, base);
  E(ctx, 18, 9.4, 18, 4.2, base);
  E(ctx, 54, 9.4, 16, 4.2, base);
}

export function paintCloudSm(ctx, dark) {
  const base = dark ? 'rgba(30,42,58,0.55)' : 'rgba(255,250,238,0.7)';
  E(ctx, 26, 7, 24, 4.6, base);
  E(ctx, 13, 8.6, 12, 3.4, base);
  E(ctx, 39, 8.6, 11, 3.4, base);
}

export function paintSun(ctx) {
  D(ctx, 14, 14, 10.4, PAL.lampGlow);
  D(ctx, 14, 14, 7.2, '#fff3c4');
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    L(ctx, 14 + Math.cos(a) * 12, 14 + Math.sin(a) * 12, 14 + Math.cos(a) * 16.4, 14 + Math.sin(a) * 16.4, 'rgba(255,227,150,0.85)', 2);
  }
}

export function paintMoon(ctx) {
  D(ctx, 12, 12, 9.6, PAL.paper);
  D(ctx, 8.6, 9.4, 7.6, '#16283e');
  D(ctx, 15.4, 14.6, 1.6, PAL.paperDim);
}

export function paintGull(ctx, frame) {
  const flap = frame === 0 ? 2 : -1.4;
  ctx.strokeStyle = 'rgba(36,26,18,0.8)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0.6, 3 + flap);
  ctx.quadraticCurveTo(4, 0.6, 6, 3);
  ctx.quadraticCurveTo(8, 0.6, 11.4, 3 + flap);
  ctx.stroke();
}

// The far shore, 384x24: two headlands and the lighthouse, day and
// night variants. The beam is drawn live (it sweeps with the tick).
export function paintShore(ctx, night) {
  const head = night ? '#0f2233' : '#3d6b74';
  const headDark = night ? '#0a1a28' : '#2c545e';
  P(ctx, [[0, 24], [30, 9], [64, 5], [98, 16], [120, 24]], head);
  P(ctx, [[298, 24], [330, 12], [362, 10], [384, 17], [384, 24]], headDark);
  R(ctx, 49, 2, 7, 17, night ? '#7a6a52' : PAL.paper);
  R(ctx, 49, 6, 7, 3.2, PAL.noodleRed);
  R(ctx, 49, 13, 7, 3.2, PAL.noodleRed);
  R(ctx, 47.6, -0.6, 9.8, 3.4, PAL.inkSoft);
  if (night) D(ctx, 52.5, 1.2, 2.2, PAL.lampGlow);
  // Harbour cottages on the right headland, windows lit at night.
  for (const [hx, hy] of [[318, 16], [332, 14], [348, 15]]) {
    R(ctx, hx, hy, 9, 7, night ? '#0d1c2a' : '#2c545e');
    P(ctx, [[hx - 1, hy], [hx + 10, hy], [hx + 4.5, hy - 3.4]], PAL.inkSoft);
    if (night) R(ctx, hx + 3, hy + 2.6, 2.4, 2.4, PAL.lampGlow);
  }
}

// The deck strip, 384x20: planks, nail heads, a lit top edge and the
// dark front face the pilings hang from.
export function paintDeck(ctx) {
  R(ctx, 0, 0, 384, 18, PAL.board);
  R(ctx, 0, 0, 384, 6, PAL.boardLight);
  R(ctx, 0, 0, 384, 2, PAL.boardPale);
  R(ctx, 0, 14, 384, 4, '#54371f');
  R(ctx, 0, 18, 384, 2, PAL.inkSoft);
  ctx.fillStyle = 'rgba(27,23,20,0.4)';
  for (let x = 8; x < 384; x += 16) {
    ctx.fillRect(x, 2, 1, 14);
    ctx.fillRect(x + 5, 3, 1.4, 1.4);
    ctx.fillRect(x + 5, 11, 1.4, 1.4);
  }
  ctx.fillStyle = 'rgba(255,246,216,0.14)';
  for (let x = 24; x < 384; x += 48) ctx.fillRect(x, 4, 9, 1.4);
}

// 9-slice panel sources, 24x24 with 8px corners: dark line outside,
// banded fill, lit top edge, corner studs. Four styles, one family.
export function paintPanel(ctx, style) {
  const fills = {
    ink: ['#33241a', '#241a12', '#1d140d'],
    wood: [PAL.boardLight, PAL.board, '#7c4f2c'],
    brass: [PAL.brassLight, PAL.brass, '#c08f2e'],
    paper: ['#f7efda', PAL.paper, '#dcc9a0'],
  }[style];
  R(ctx, 0, 0, 24, 24, PAL.ink);
  R(ctx, 1, 1, 22, 22, fills[1]);
  R(ctx, 1, 1, 22, 7, fills[0]);
  R(ctx, 1, 17, 22, 6, fills[2]);
  R(ctx, 1, 1, 22, 1, 'rgba(255,246,216,0.35)');
  R(ctx, 1, 22, 22, 1, 'rgba(18,13,9,0.3)');
  R(ctx, 3, 3, 2, 2, PAL.ink);
  R(ctx, 19, 3, 2, 2, PAL.ink);
  R(ctx, 3, 19, 2, 2, PAL.ink);
  R(ctx, 19, 19, 2, 2, PAL.ink);
}

// The want bubble a customer carries: paper, ink outline, tail down.
export function paintBubble(ctx) {
  R(ctx, 0, 0, 20, 14, PAL.ink);
  R(ctx, 1, 1, 18, 12, PAL.paper);
  P(ctx, [[7, 13], [13, 13], [10, 17]], PAL.paper);
  P(ctx, [[6, 13], [14, 13], [10, 17.6]], PAL.ink);
  P(ctx, [[7.4, 13], [12.6, 13], [10, 16.6]], PAL.paper);
}

// The 8x8 icon set: solid-fill pixel marks, one weight, no emoji.
// Icon names match the systems they label (weather, goods, clerks).
export function paintIcon(ctx, name) {
  if (name === 'coin') {
    D(ctx, 4, 4, 3.4, PAL.brassDark);
    D(ctx, 4, 4, 2.5, PAL.brassLight);
    R(ctx, 3.5, 2.2, 1, 3.6, PAL.brassDark);
  } else if (name === 'cal') {
    R(ctx, 0.6, 1.4, 6.8, 6, PAL.paper);
    R(ctx, 0.6, 1.4, 6.8, 1.8, PAL.noodleRed);
    R(ctx, 1.8, 0.4, 1.2, 2, PAL.inkSoft);
    R(ctx, 5, 0.4, 1.2, 2, PAL.inkSoft);
    R(ctx, 2, 4.2, 1.4, 1.4, PAL.inkSoft);
    R(ctx, 4.6, 4.2, 1.4, 1.4, PAL.inkSoft);
  } else if (name === 'fog') {
    R(ctx, 0.4, 1.6, 7.2, 1.5, PAL.fog);
    R(ctx, 1.6, 3.8, 6, 1.5, PAL.fog);
    R(ctx, 0.4, 6, 7.2, 1.5, PAL.fog);
  } else if (name === 'rain') {
    R(ctx, 1, 0.6, 1.4, 3.4, PAL.waterPale);
    R(ctx, 3.4, 2.2, 1.4, 3.4, PAL.waterPale);
    R(ctx, 5.8, 0.6, 1.4, 3.4, PAL.waterPale);
    R(ctx, 2.2, 5.6, 1.4, 2, PAL.waterPale);
    R(ctx, 4.6, 5.6, 1.4, 2, PAL.waterPale);
  } else if (name === 'sun') {
    D(ctx, 4, 4, 2.2, PAL.brassLight);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      L(ctx, 4 + Math.cos(a) * 3, 4 + Math.sin(a) * 3, 4 + Math.cos(a) * 4, 4 + Math.sin(a) * 4, PAL.brassLight, 1.1);
    }
  } else if (name === 'gale') {
    ctx.strokeStyle = '#e8e2d4';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0.6, 1.8 + i * 2.4);
      ctx.quadraticCurveTo(4.4, 0.6 + i * 2.4, 7.4, 1.8 + i * 2.4);
      ctx.stroke();
    }
  } else if (name === 'lamp') {
    R(ctx, 2.6, 0.2, 2.8, 1.6, PAL.brassDark);
    D(ctx, 4, 4.6, 2.7, PAL.lampGlow);
    R(ctx, 3.4, 3.4, 1.2, 2.4, PAL.lampCore);
    R(ctx, 2.4, 7, 3.2, 1, PAL.inkSoft);
  } else if (name === 'noodle') {
    R(ctx, 2, 0.4, 1, 2, PAL.paper);
    R(ctx, 4.6, 0.4, 1, 2, PAL.paper);
    R(ctx, 0.4, 3.2, 7.2, 1.8, PAL.noodleRed);
    R(ctx, 1.4, 5, 5.2, 1.4, PAL.noodleRed);
    R(ctx, 2.4, 6.4, 3.2, 1.2, PAL.noodleDark);
  } else if (name === 'coil') {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(4, 4, 2.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(4, 4, 1.3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (name === 'clerk') {
    D(ctx, 4, 2.6, 1.9, PAL.skin);
    R(ctx, 1.8, 0.6, 4.4, 1.4, PAL.brassLight);
    R(ctx, 1.6, 4.8, 4.8, 2.8, PAL.paper);
    R(ctx, 1.6, 4.8, 4.8, 1, PAL.noodleRed);
  } else if (name === 'crate') {
    R(ctx, 0.6, 1.2, 6.8, 5.8, PAL.boardLight);
    R(ctx, 0.6, 1.2, 6.8, 1.2, PAL.boardDark);
    L(ctx, 0.6, 1.2, 7.4, 7, PAL.boardDark, 1);
    L(ctx, 7.4, 1.2, 0.6, 7, PAL.boardDark, 1);
  } else if (name === 'arrow-up') {
    P(ctx, [[4, 0.6], [7.4, 5.4], [0.6, 5.4]], PAL.up);
    R(ctx, 3, 5.4, 2, 2, PAL.up);
  } else if (name === 'arrow-down') {
    P(ctx, [[0.6, 2.6], [7.4, 2.6], [4, 7.4]], PAL.down);
    R(ctx, 3, 0.6, 2, 2, PAL.down);
  } else if (name === 'arrow-flat') {
    R(ctx, 0.6, 3.2, 6.8, 1.8, PAL.ropeDim);
  } else if (name === 'pause') {
    R(ctx, 1.6, 1, 1.8, 6, PAL.ink);
    R(ctx, 4.6, 1, 1.8, 6, PAL.ink);
  } else if (name === 'play') {
    P(ctx, [[2, 0.8], [6.8, 4], [2, 7.2]], PAL.ink);
  } else if (name === 'snd') {
    P(ctx, [[0.8, 3], [3, 3], [5.4, 1], [5.4, 7], [3, 5], [0.8, 5]], PAL.ink);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(5.6, 4, 1.8, -0.9, 0.9);
    ctx.stroke();
  } else if (name === 'mute') {
    P(ctx, [[0.8, 3], [3, 3], [5.4, 1], [5.4, 7], [3, 5], [0.8, 5]], PAL.ink);
    L(ctx, 6, 2.6, 7.6, 5.4, PAL.down, 1.2);
    L(ctx, 7.6, 2.6, 6, 5.4, PAL.down, 1.2);
  } else if (name === 'check') {
    L(ctx, 1, 4.4, 3.2, 6.6, PAL.up, 1.8);
    L(ctx, 3.2, 6.6, 7.2, 1.4, PAL.up, 1.8);
  } else if (name === 'cross') {
    L(ctx, 1.6, 1.6, 6.4, 6.4, PAL.down, 1.8);
    L(ctx, 6.4, 1.6, 1.6, 6.4, PAL.down, 1.8);
  } else if (name === 'star') {
    P(ctx, [[4, 0.4], [5, 3], [7.8, 3.2], [5.6, 5], [6.4, 7.6], [4, 6], [1.6, 7.6], [2.4, 5], [0.2, 3.2], [3, 3]], PAL.brassLight);
  }
}
