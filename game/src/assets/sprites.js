// Sprite painters: every stall, customer, boat, icon and panel tile
// on the pier is drawn here once, in code, into the boot atlas.
// Painters are pure functions of the fixed palette - integer
// coordinates, no clocks, no random draws - so the atlas is the same
// on every boot and the renderer only ever blits. Each painter draws
// its sprite at the origin in logical pixels; the atlas baker scales
// 2x into device pixels. Silhouette first: each stall and each crowd
// segment must read with its label covered.
//
// r6 clarity pass: every stall is built around ONE oversized
// signature prop readable at contact-sheet size - the lamp kiosk's
// ribbed lanterns and counter lamp, the noodle barge's giant bowl
// with chopsticks and noren, the net loft's diamond net and rope
// coils. Hero shapes are stepped pixel forms with 1px ink outlines;
// the icon set is explicit 8x8 pixel maps, copies of the heroes.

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

// A 1px ink outline around a rectangle: the hard edge that keeps a
// shape readable when the contact sheet shrinks it.
function inkBox(ctx, x, y, w, h) {
  R(ctx, x, y, w, 1, PAL.ink);
  R(ctx, x, y + h - 1, w, 1, PAL.ink);
  R(ctx, x, y, 1, h, PAL.ink);
  R(ctx, x + w - 1, y, 1, h, PAL.ink);
}

// A stepped disc: rows of exact rectangles approximating a circle,
// so hero round shapes (bowls, coils, lanterns) bake without the
// anti-aliased fringe an arc leaves at this size.
function stepDisc(ctx, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    R(ctx, cx - half, cy + dy, half * 2 + 1, 1, color);
  }
}

function stepRing(ctx, cx, cy, r, color, hole) {
  stepDisc(ctx, cx, cy, r, color);
  if (hole) stepDisc(ctx, cx, cy, Math.max(1, r - 2), hole);
}

// A stepped ellipse (bowl rims, broth surfaces).
function stepEllipse(ctx, cx, cy, rx, ry, color) {
  for (let dy = -ry; dy <= ry; dy += 1) {
    const half = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    R(ctx, cx - half, cy + dy, half * 2 + 1, 1, color);
  }
}

// A stepped diagonal: whole-pixel steps along a slope, for
// chopsticks, oars and rigging that must stay crisp.
function stepLine(ctx, x1, y1, x2, y2, color, w) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i += 1) {
    const x = Math.round(x1 + ((x2 - x1) * i) / steps);
    const y = Math.round(y1 + ((y2 - y1) * i) / steps);
    R(ctx, x, y, w || 1, w || 1, color);
  }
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
  L(ctx, x + 8, y, x + w - 8, y, PAL.ink, 1.4);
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

// The lamp kiosk's signature prop: a big ribbed lantern, 13x19 -
// stepped glass body with ink outline, two rib lines, a hard core
// highlight. Readable as "lamp" with the sign covered.
function paintHeroLantern(ctx, x, y, body) {
  R(ctx, x + 5, y - 5, 2, 5, PAL.ropeDim);
  R(ctx, x + 2, y, 9, 2, PAL.ink);
  R(ctx, x + 1, y + 2, 11, 12, body);
  inkBox(ctx, x + 1, y + 2, 11, 12);
  R(ctx, x + 4, y + 3, 1.6, 10, PAL.inkSoft);
  R(ctx, x + 8, y + 3, 1.6, 10, PAL.inkSoft);
  R(ctx, x + 5.4, y + 5, 2.4, 6, PAL.lampCore);
  R(ctx, x + 2, y + 14, 9, 2, PAL.ink);
  R(ctx, x + 5, y + 16, 2, 2, PAL.brassDark);
}

// A counter lamp with a stepped flame: the lamp stall's second hero,
// planted on the counter where the clerk's hands are.
function paintCounterLamp(ctx, x, y) {
  R(ctx, x + 4, y + 17, 10, 2.4, PAL.ink);
  R(ctx, x + 7, y + 12, 3.6, 5, PAL.brassDark);
  R(ctx, x + 1, y + 1, 16, 12, PAL.lampGlow);
  inkBox(ctx, x + 1, y + 1, 16, 12);
  R(ctx, x + 8, y + 3, 2.4, 4, PAL.amber);
  R(ctx, x + 6.6, y + 6, 5.2, 3, PAL.amber);
  R(ctx, x + 8.4, y + 4.6, 1.6, 3.4, PAL.lampCore);
  R(ctx, x + 4, y - 1.4, 10, 2.4, PAL.ink);
  R(ctx, x + 2.4, y + 2, 1.6, 10, PAL.inkSoft);
  R(ctx, x + 14, y + 2, 1.6, 10, PAL.inkSoft);
}

// The noodle barge's signature prop: a giant bowl, 48 wide - stepped
// rim and broth, noodle squiggles, chopsticks lifting strands.
function paintHeroBowl(ctx, cx, rimY) {
  // Chopsticks rising to the upper left (clear of the price tag at
  // the stall's right shoulder), strands hanging from them.
  stepLine(ctx, cx - 5, rimY - 2, cx - 19, rimY - 20, PAL.inkSoft, 2);
  stepLine(ctx, cx - 9, rimY - 2, cx - 22, rimY - 18, PAL.boardDark, 2);
  for (const sx of [cx - 13, cx - 10, cx - 7]) {
    R(ctx, sx, rimY - 11, 1.8, 5, '#f2d38a');
    R(ctx, sx + 1, rimY - 6, 1.8, 5, '#f2d38a');
    R(ctx, sx, rimY - 2, 1.8, 3, '#f2d38a');
  }
  // Broth surface with three noodle squiggles.
  stepEllipse(ctx, cx, rimY, 24, 4.6, PAL.paper);
  stepEllipse(ctx, cx, rimY, 21, 3.4, '#f7e8c8');
  for (const [ox, oy] of [[-14, -1], [-3, 0], [8, -1]]) {
    R(ctx, cx + ox, rimY + oy, 3.4, 1.6, '#e8b23e');
    R(ctx, cx + ox + 3.4, rimY + oy + 1.2, 3.4, 1.6, '#e8b23e');
    R(ctx, cx + ox + 6.8, rimY + oy, 3.4, 1.6, '#e8b23e');
  }
  stepEllipse(ctx, cx - 16, rimY - 1, 3.4, 1.8, PAL.up);
  stepEllipse(ctx, cx + 16, rimY, 3.4, 1.8, PAL.noodleRed);
  // Bowl body: stepped trapezoid, red with a paper band and foot.
  for (let i = 0; i < 12; i += 1) {
    const w = 48 - i * 2.6;
    R(ctx, cx - w / 2, rimY + 3 + i, w, 1, i === 2 ? PAL.paper : PAL.noodleRed);
  }
  R(ctx, cx - 24, rimY + 2, 1.8, 12, PAL.ink);
  R(ctx, cx + 22.2, rimY + 2, 1.8, 12, PAL.ink);
  R(ctx, cx - 9, rimY + 15, 18, 2.6, PAL.noodleDark);
  R(ctx, cx - 9, rimY + 15, 18, 1, PAL.ink);
}

// The noren curtain: three hanging strips under the noodle awning,
// red and paper with a ring emblem - a second noodle-shop tell.
function paintNorenCurtain(ctx, x, y) {
  const strips = [PAL.noodleRed, PAL.paper, PAL.noodleRed];
  strips.forEach((color, i) => {
    const sx = x + i * 15;
    R(ctx, sx, y, 13, 13, color);
    inkBox(ctx, sx, y, 13, 13);
    if (color === PAL.noodleRed) {
      stepRing(ctx, sx + 6, y + 6, 3, PAL.paper, PAL.noodleRed);
    } else {
      stepRing(ctx, sx + 6, y + 6, 3, PAL.noodleRed, PAL.paper);
    }
  });
  R(ctx, x - 2, y - 2, 47, 2, PAL.ink);
}

// The net loft's signature prop: an oversized rope coil - stepped
// concentric rings with an ink outer edge, larger than the price tag.
function paintHeroCoil(ctx, cx, cy, r) {
  stepDisc(ctx, cx, cy, r, PAL.ink);
  stepDisc(ctx, cx, cy, r - 1, PAL.rope);
  stepDisc(ctx, cx, cy, Math.round(r * 0.68), PAL.ropeDim);
  stepDisc(ctx, cx, cy, Math.round(r * 0.48), PAL.rope);
  stepDisc(ctx, cx, cy, Math.max(2, Math.round(r * 0.26)), PAL.inkSoft);
  R(ctx, cx - r + 2, cy - r + 2, 3, 2, PAL.paper);
}

// A diamond-mesh net panel: crisp diagonal lattice with a rope border.
function paintDiamondNet(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = `rgba(228,212,176,${alpha})`;
  ctx.lineWidth = 1.3;
  for (let i = -h; i < w + h; i += 6) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h, y + h);
    ctx.stroke();
  }
  ctx.restore();
  R(ctx, x, y, w, 1.6, PAL.ropeDim);
  R(ctx, x, y + h - 1.6, w, 1.6, PAL.ropeDim);
}

// A red-and-white harbour buoy, ink-outlined: the net loft's colour pop.
function paintBuoyProp(ctx, x, y) {
  R(ctx, x + 3, y - 4, 1.6, 4, PAL.ropeDim);
  stepDisc(ctx, x + 4, y + 4, 5, PAL.ink);
  stepDisc(ctx, x + 4, y + 4, 4, PAL.paper);
  R(ctx, x, y + 1, 9, 3, PAL.noodleRed);
  R(ctx, x + 2.4, y - 1, 3.4, 2, PAL.inkSoft);
}

// Lamp kiosk, 92x96 at (centre - 46, 56). Signature: ribbed
// lantern cluster + flamed counter lamp under a peaked teal gable.
export function paintLampStall(ctx) {
  // Mast with its lantern cluster (tops sit behind the sign band;
  // the lanterns themselves hang below it, in the clear).
  R(ctx, 3, 8, 4.4, 88, PAL.boardDark);
  R(ctx, 3, 8, 1.6, 88, PAL.boardLight);
  R(ctx, 3, 8, 1, 88, PAL.ink);
  R(ctx, 0, 12, 20, 3, PAL.boardDark);
  stepDisc(ctx, 5, 6, 3, PAL.brassDark);
  paintHeroLantern(ctx, 0, 30, PAL.lampGlow);
  paintHeroLantern(ctx, 11, 44, PAL.brassLight);
  // Peaked gable roof with ink outline and a brass finial.
  P(ctx, [[12, 46], [90, 46], [51, 24]], PAL.teal);
  P(ctx, [[51, 24], [90, 46], [51, 46]], PAL.tealDark);
  stepLine(ctx, 12, 46, 51, 24, PAL.ink, 2);
  stepLine(ctx, 51, 24, 90, 46, PAL.ink, 2);
  R(ctx, 49, 20, 4, 5, PAL.brassDark);
  stepDisc(ctx, 51, 19, 2.4, PAL.brassLight);
  for (let vx = 13; vx < 88; vx += 7) {
    ctx.fillStyle = PAL.teal;
    ctx.beginPath();
    ctx.arc(vx + 3, 46, 3.2, 0, Math.PI);
    ctx.fill();
  }
  R(ctx, 12, 45, 78, 2, PAL.ink);
  // Walls.
  R(ctx, 16, 48, 72, 48, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = 25; x < 88; x += 9) ctx.fillRect(x, 48, 1, 48);
  R(ctx, 16, 48, 72, 3, PAL.boardLight);
  R(ctx, 16, 93, 72, 3, PAL.boardDark);
  inkBox(ctx, 16, 48, 72, 48);
  // Window: three hero lanterns in a row over a warm interior.
  interior(ctx, 22, 52, 58, 26);
  inkBox(ctx, 22, 52, 58, 26);
  paintHeroLantern(ctx, 26, 54, PAL.lampGlow);
  paintHeroLantern(ctx, 43, 54, PAL.brassLight);
  paintHeroLantern(ctx, 60, 54, PAL.lampGlow);
  R(ctx, 22, 76, 58, 2, PAL.boardDark);
  // Counter with the flamed counter lamp at its right end.
  R(ctx, 12, 80, 78, 4, PAL.boardLight);
  R(ctx, 12, 80, 78, 1.4, PAL.boardPale);
  R(ctx, 12, 83, 78, 1.4, PAL.ink);
  paintCounterLamp(ctx, 72, 60);
  R(ctx, 16, 84, 72, 12, PAL.boardDark);
  L(ctx, 16, 90, 88, 90, PAL.inkSoft, 1.2);
  // A crate of glass chimneys at the counter's foot.
  R(ctx, 74, 84, 14, 12, PAL.boardLight);
  inkBox(ctx, 74, 84, 14, 12);
  R(ctx, 74, 84, 14, 2, PAL.boardDark);
  for (const cx2 of [77, 81, 85]) {
    R(ctx, cx2, 79, 3, 6, PAL.waterPale);
    R(ctx, cx2, 79, 3, 1.4, PAL.brassDark);
    R(ctx, cx2, 79, 1, 6, PAL.ink);
  }
}

// Noodle barge, 100x92 at (centre - 50, 60). Signature: giant bowl
// + noren curtain + steaming pot on a hull - the stall that floats.
export function paintNoodleStall(ctx) {
  // Chimney with a soot cap.
  R(ctx, 72, 16, 8, 20, PAL.inkSoft);
  R(ctx, 70, 13, 12, 4, PAL.boardDark);
  R(ctx, 73.4, 16, 2, 20, PAL.board);
  inkBox(ctx, 72, 16, 8, 20);
  // Cabin and flat striped awning.
  R(ctx, 10, 46, 80, 34, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = 19; x < 90; x += 10) ctx.fillRect(x, 46, 1, 34);
  inkBox(ctx, 10, 46, 80, 34);
  awning(ctx, 6, 34, 88, PAL.noodleRed, PAL.paper);
  // Window interior behind the heroes.
  interior(ctx, 14, 50, 72, 26);
  inkBox(ctx, 14, 50, 72, 26);
  // The steaming pot, left: stepped body, broth disc, static puffs.
  stepDisc(ctx, 25, 60, 3, '#fffaf0');
  stepDisc(ctx, 29, 55, 2.4, '#fffaf0');
  R(ctx, 15, 64, 20, 11, '#3a3f44');
  inkBox(ctx, 15, 64, 20, 11);
  stepEllipse(ctx, 25, 64, 9, 2.6, '#f7e8c8');
  R(ctx, 19, 63, 3, 1.4, '#e8b23e');
  R(ctx, 26, 64, 3, 1.4, '#e8b23e');
  R(ctx, 13, 67, 3, 2, PAL.inkSoft);
  R(ctx, 34, 67, 3, 2, PAL.inkSoft);
  R(ctx, 15, 73, 20, 2, '#2c3034');
  // Noren curtain across the window top, left of the bowl.
  paintNorenCurtain(ctx, 12, 48);
  // The giant bowl, right of the clerks, chopsticks up - drawn last
  // so it stands in front of the curtain, on its counter shelf. Rim
  // above clerk head height so the bowl reads over the queue.
  R(ctx, 48, 69, 48, 3, PAL.boardLight);
  R(ctx, 48, 71, 48, 1.4, PAL.ink);
  R(ctx, 52, 72, 3, 6, PAL.boardDark);
  R(ctx, 90, 72, 3, 6, PAL.boardDark);
  paintHeroBowl(ctx, 72, 52);
  // Stack of spare bowls at the shelf's right end.
  for (let i = 0; i < 3; i += 1) {
    const sy = 66 - i * 3.4;
    P(ctx, [[90, sy], [99, sy], [97, sy + 3], [92, sy + 3]], i % 2 ? PAL.paper : PAL.noodleRed);
    R(ctx, 90, sy, 9, 1, PAL.ink);
  }
  // Counter, then the hull it floats on.
  R(ctx, 6, 78, 88, 4, PAL.boardLight);
  R(ctx, 6, 78, 88, 1.4, PAL.boardPale);
  R(ctx, 6, 81, 88, 1.4, PAL.ink);
  P(ctx, [[2, 82], [98, 82], [88, 92], [12, 92]], PAL.boardDark);
  R(ctx, 2, 82, 96, 2.6, PAL.boardLight);
  R(ctx, 4, 86, 92, 2, PAL.noodleRed);
  L(ctx, 14, 90, 86, 90, PAL.inkSoft, 1.4);
}

// Net loft, 100x96 at (centre - 50, 56). Signature: diamond net +
// oversized rope coils + red buoys on a thickened A-frame.
export function paintNetStall(ctx) {
  // A-frame timbers, thick with ink edges.
  stepLine(ctx, 6, 96, 50, 8, PAL.boardDark, 6);
  stepLine(ctx, 94, 96, 50, 8, PAL.boardDark, 6);
  stepLine(ctx, 9, 94, 50, 12, PAL.boardLight, 2);
  stepLine(ctx, 91, 94, 50, 12, PAL.inkSoft, 2);
  R(ctx, 22, 32, 56, 4, PAL.boardDark);
  R(ctx, 22, 32, 56, 1.4, PAL.ink);
  R(ctx, 15, 56, 70, 3.4, PAL.boardDark);
  stepDisc(ctx, 50, 6, 3.4, PAL.ink);
  stepDisc(ctx, 50, 6, 2.4, PAL.brassLight);
  // Diamond nets: full panel on the right slope, lighter on the left.
  paintDiamondNet(ctx, 52, 14, 34, 42, 0.85);
  paintDiamondNet(ctx, 16, 22, 26, 34, 0.45);
  // Hanging hero coil and buoys from the top crossbar.
  L(ctx, 62, 34, 62, 36, PAL.ropeDim, 1.6);
  paintHeroCoil(ctx, 62, 46, 10);
  paintBuoyProp(ctx, 32, 40);
  paintBuoyProp(ctx, 80, 38);
  // A second coil hanging lower left.
  L(ctx, 28, 56, 28, 60, PAL.ropeDim, 1.6);
  paintHeroCoil(ctx, 28, 68, 8);
  // Oar leaning on the left leg.
  stepLine(ctx, 14, 88, 24, 54, PAL.boardLight, 3);
  P(ctx, [[10, 96], [20, 96], [18, 86], [12, 86]], PAL.board);
  R(ctx, 12, 90, 6, 1.4, PAL.ink);
  // Counter crate with a coil stack and rope ends.
  R(ctx, 36, 78, 52, 18, PAL.board);
  inkBox(ctx, 36, 78, 52, 18);
  R(ctx, 36, 78, 52, 3, PAL.boardLight);
  L(ctx, 36, 87, 88, 87, PAL.boardDark, 1.4);
  paintHeroCoil(ctx, 74, 72, 8);
  paintHeroCoil(ctx, 84, 75, 6);
  stepLine(ctx, 44, 78, 52, 84, PAL.rope, 2);
  stepLine(ctx, 52, 84, 60, 79, PAL.ropeDim, 2);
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

// A brass coin with its dollar struck in, 12x12: stepped discs with
// an ink ring so it stays a coin at thumbnail size.
export function paintCoin(ctx) {
  stepDisc(ctx, 6, 6, 5.6, PAL.ink);
  stepDisc(ctx, 6, 6, 4.8, PAL.brassDark);
  stepDisc(ctx, 6, 6, 3.8, PAL.brassLight);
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

// Steam wisps, three rising frames, 14x18: solid stepped puffs with
// a shaded foot, not alpha fog - steam you can see on the sheet.
export function paintSteam(ctx, frame) {
  const puffs = [
    [[7, 14, 3.4], [5, 9, 2.6], [8, 5, 2]],
    [[6, 13, 3], [8, 8, 2.6], [6, 4, 1.8]],
    [[8, 14, 3.2], [6, 9.4, 2.4], [9, 5, 1.7]],
  ][frame];
  puffs.forEach(([x, y, r], i) => {
    stepDisc(ctx, x, y, r, i === 0 ? '#e8e2d4' : '#fffaf0');
    stepDisc(ctx, x - 0.6, y - 0.6, Math.max(1, r - 1.2), '#ffffff');
  });
}

// People: one painter per segment/clerk, three frames each (16x36,
// feet at 36). Segment reads by silhouette - capped locals, satchel
// strollers, wide-brim tourists - with ink outlines (r6).
function personBase(ctx, frame, coat, coatHi, legSpread) {
  const legA = frame === 0 ? legSpread : 0;
  const legB = frame === 1 ? legSpread : 0;
  R(ctx, 3.4, 27 + legA * 0.4, 3.4, 9 - legA * 0.4, PAL.inkSoft);
  R(ctx, 9.2, 27 + legB * 0.4, 3.4, 9 - legB * 0.4, PAL.inkSoft);
  R(ctx, 2.6, 34.6 + legA * 0.4, 4.6, 1.6, PAL.ink);
  R(ctx, 8.8, 34.6 + legB * 0.4, 4.6, 1.6, PAL.ink);
  R(ctx, 2.4, 12, 11.2, 16, coat);
  inkBox(ctx, 2.4, 12, 11.2, 16);
  R(ctx, 3.4, 13, 2.4, 14, coatHi);
  R(ctx, 2.4, 23, 11.2, 2.2, PAL.inkSoft);
  if (frame === 2) {
    R(ctx, 12.4, 15, 3.6, 2.6, PAL.skin);
    R(ctx, 12.4, 15, 3.6, 1, PAL.ink);
  } else {
    R(ctx, 12.4, 17, 3, 2.4, PAL.skin);
  }
  stepDisc(ctx, 8, 8, 4.8, PAL.ink);
  stepDisc(ctx, 8, 8, 4, PAL.skin);
}

export function paintLocal(ctx, frame) {
  personBase(ctx, frame, '#3f8ea0', 'rgba(255,246,216,0.3)', 2.6);
  // Flat cap with a long brim and a red scarf: the wharf regular.
  R(ctx, 3, 2.2, 10, 3.4, PAL.brassDark);
  inkBox(ctx, 3, 2.2, 10, 3.4);
  R(ctx, 10.6, 4.4, 5, 1.8, PAL.brassDark);
  R(ctx, 4.4, 11.2, 7.2, 2.4, PAL.noodleRed);
  R(ctx, 4.4, 11.2, 7.2, 1, PAL.ink);
}

export function paintStroller(ctx, frame) {
  personBase(ctx, frame, '#c07f3e', 'rgba(255,246,216,0.3)', 3);
  // Bare hair and a big satchel on the hip.
  ctx.fillStyle = PAL.inkSoft;
  ctx.beginPath();
  ctx.arc(8, 7.4, 4.4, Math.PI, Math.PI * 2);
  ctx.fill();
  R(ctx, 0.4, 19, 5, 6.4, PAL.boardDark);
  inkBox(ctx, 0.4, 19, 5, 6.4);
  R(ctx, 0.4, 19, 5, 1.8, PAL.boardLight);
  R(ctx, 2, 22, 1.8, 1.8, PAL.brassLight);
  L(ctx, 3, 19, 8, 12.6, PAL.boardDark, 1.4);
}

export function paintTourist(ctx, frame) {
  personBase(ctx, frame, '#8a5aa0', 'rgba(255,246,216,0.3)', 2.4);
  // Extra-wide brim and a camera on a strap.
  R(ctx, 0.6, 4.4, 14.8, 2.2, PAL.boardDark);
  R(ctx, 0.6, 4.4, 14.8, 1, PAL.ink);
  R(ctx, 4.4, 0.8, 7.2, 3.8, PAL.boardDark);
  inkBox(ctx, 4.4, 0.8, 7.2, 3.8);
  R(ctx, 5, 15.6, 6.2, 4.6, PAL.inkSoft);
  inkBox(ctx, 5, 15.6, 6.2, 4.6);
  stepDisc(ctx, 8.1, 17.9, 1.6, PAL.waterPale);
  R(ctx, 5.8, 14.6, 1.6, 1.2, PAL.noodleRed);
  L(ctx, 5.4, 15.6, 8, 11.6, PAL.inkSoft, 1);
}

// Clerks, 16x32, feet at 32. The first clerk wears paper and red;
// the second clerk (behind the upgrade) wears teal. Frame 1 serves.
function clerkBase(ctx, frame, shirt, band) {
  R(ctx, 3.4, 24, 3.4, 8, PAL.inkSoft);
  R(ctx, 9.2, 24, 3.4, 8, PAL.inkSoft);
  R(ctx, 2.4, 10, 11.2, 15, shirt);
  inkBox(ctx, 2.4, 10, 11.2, 15);
  R(ctx, 2.4, 10, 11.2, 3.4, band);
  R(ctx, 3.4, 11, 2.2, 13, 'rgba(255,246,216,0.35)');
  if (frame === 1) {
    R(ctx, 12.6, 13, 3.6, 2.6, PAL.skin);
    R(ctx, 12.6, 13, 3.6, 1, PAL.ink);
  } else {
    R(ctx, 12.6, 15.4, 3, 2.4, PAL.skin);
  }
  stepDisc(ctx, 8, 6.6, 4.8, PAL.ink);
  stepDisc(ctx, 8, 6.6, 4, PAL.skin);
  R(ctx, 3, 1, 10, 3.2, PAL.brassLight);
  inkBox(ctx, 3, 1, 10, 3.2);
  R(ctx, 3, 3.8, 10, 1.2, PAL.brassDark);
}

export function paintClerk(ctx, frame) {
  clerkBase(ctx, frame, PAL.paper, PAL.noodleRed);
}

export function paintClerk2(ctx, frame) {
  clerkBase(ctx, frame, PAL.waterLight, PAL.tealDark);
}

// Pier furniture: crates, barrels, baskets, cart, posts, pilings -
// ink-outlined so the clutter reads as cargo, not noise (r6).
export function paintCrate(ctx) {
  R(ctx, 0, 0, 14, 13, PAL.boardLight);
  inkBox(ctx, 0, 0, 14, 13);
  R(ctx, 0, 0, 14, 2, PAL.boardDark);
  R(ctx, 0, 11, 14, 2, PAL.boardDark);
  L(ctx, 0, 0, 14, 13, PAL.boardDark, 1.2);
  L(ctx, 14, 0, 0, 13, PAL.boardDark, 1.2);
}

export function paintCrateSm(ctx) {
  R(ctx, 0, 0, 11, 10, PAL.board);
  inkBox(ctx, 0, 0, 11, 10);
  R(ctx, 0, 0, 11, 1.8, PAL.boardDark);
  R(ctx, 0, 8.2, 11, 1.8, PAL.boardDark);
  L(ctx, 0, 0, 11, 10, PAL.boardDark, 1.1);
  L(ctx, 11, 0, 0, 10, PAL.boardDark, 1.1);
}

export function paintBarrel(ctx) {
  stepDisc(ctx, 6, 6.6, 5.8, PAL.ink);
  stepDisc(ctx, 6, 6.6, 5, PAL.boardDark);
  R(ctx, 0.4, 3.6, 11.2, 1.8, PAL.brassDark);
  R(ctx, 0.4, 8.6, 11.2, 1.8, PAL.brassDark);
  R(ctx, 3, 1.4, 1.6, 10, PAL.board);
  stepDisc(ctx, 4.2, 4.8, 1.7, 'rgba(255,246,216,0.35)');
}

export function paintBasket(ctx, good) {
  P(ctx, [[1, 3], [14, 3], [11.4, 11], [3.6, 11]], PAL.boardDark);
  R(ctx, 0, 1.4, 15, 2.2, PAL.boardLight);
  R(ctx, 0, 1.4, 15, 1, PAL.ink);
  if (good === 'lamp') {
    paintHeroLantern(ctx, 1, -8, PAL.lampGlow);
  } else if (good === 'noodle') {
    stepEllipse(ctx, 7.4, 1.6, 4.6, 1.8, PAL.paper);
    R(ctx, 4.4, 0.8, 2.4, 1.2, '#e8b23e');
    R(ctx, 8.4, 1, 2.4, 1.2, '#e8b23e');
    P(ctx, [[3, 2.4], [12, 2.4], [10.4, 5], [4.6, 5]], PAL.noodleRed);
  } else {
    paintHeroCoil(ctx, 7.4, 1, 4.4);
  }
}

export function paintCart(ctx) {
  R(ctx, 4, 4, 18, 11, PAL.board);
  inkBox(ctx, 4, 4, 18, 11);
  R(ctx, 4, 4, 18, 2.4, PAL.boardLight);
  R(ctx, 2, 15, 24, 3, PAL.boardDark);
  stepDisc(ctx, 7, 20, 3.4, PAL.ink);
  stepDisc(ctx, 7, 20, 2.2, PAL.boardLight);
  stepDisc(ctx, 21, 20, 3.4, PAL.ink);
  stepDisc(ctx, 21, 20, 2.2, PAL.boardLight);
  L(ctx, 2, 16, -4, 21, PAL.boardDark, 2);
  R(ctx, 8, 0, 9, 5, PAL.boardLight);
  inkBox(ctx, 8, 0, 9, 5);
  paintHeroCoil(ctx, 19, 2, 3.4);
}

// A big deck coil, 22x22: cargo-scale version of the hero coil.
export function paintCoilLg(ctx) {
  paintHeroCoil(ctx, 11, 11, 10);
  stepLine(ctx, 18, 16, 21, 20, PAL.rope, 2);
}

// A pile of rope ends on the boards, 18x10.
export function paintRopePile(ctx) {
  stepEllipse(ctx, 9, 6, 8.4, 3.4, PAL.ink);
  stepEllipse(ctx, 9, 5.4, 7.6, 3, PAL.ropeDim);
  stepEllipse(ctx, 9, 4.6, 5.6, 2.4, PAL.rope);
  stepLine(ctx, 2, 8, 7, 5, PAL.rope, 1.6);
  stepLine(ctx, 16, 8, 11, 5, PAL.ropeDim, 1.6);
}

// A pier post with a lamp on top, 10x104: carries the bunting and
// the lantern strings from the sky down to the boards.
export function paintPost(ctx) {
  R(ctx, 3, 8, 4.4, 96, PAL.boardDark);
  R(ctx, 3, 8, 1.6, 96, PAL.boardLight);
  R(ctx, 3, 8, 1, 96, PAL.ink);
  R(ctx, 1, 100, 8.4, 4, PAL.inkSoft);
  stepDisc(ctx, 5.2, 5, 3.4, PAL.ink);
  R(ctx, 3.4, 3.4, 3.6, 3.6, PAL.lampGlow);
  R(ctx, 4.4, 4.2, 1.6, 2, PAL.lampCore);
}

export function paintPiling(ctx) {
  R(ctx, 1.4, 0, 7, 76, PAL.inkSoft);
  R(ctx, 1.4, 0, 2.2, 76, PAL.boardDark);
  R(ctx, 1.4, 0, 1, 76, PAL.ink);
  R(ctx, 0.4, 4, 9, 3, 'rgba(127,200,214,0.35)');
  R(ctx, 0.4, 40, 9, 2, 'rgba(127,200,214,0.2)');
}

// Bunting flags and string lanterns.
export function paintFlag(ctx, color) {
  P(ctx, [[0.4, 0], [7.6, 0], [4, 7.4]], color);
  R(ctx, 0.4, 0, 7.2, 1.2, 'rgba(255,246,216,0.3)');
  stepLine(ctx, 0.4, 0, 4, 7.4, PAL.ink, 1);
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
  stepLine(ctx, 43, 4, 62, 27, PAL.inkSoft, 1.2);
  P(ctx, [[37, 8], [37, 27], [24, 27]], '#d9c9a3');
  P(ctx, [[4, 28], [84, 28], [72, 42], [16, 42]], PAL.boardDark);
  R(ctx, 4, 28, 80, 3, PAL.boardLight);
  R(ctx, 4, 28, 80, 1.2, PAL.ink);
  R(ctx, 20, 20, 13, 8, PAL.board);
  inkBox(ctx, 20, 20, 13, 8);
  R(ctx, 34, 18, 10, 10, PAL.boardLight);
  inkBox(ctx, 34, 18, 10, 10);
  stepDisc(ctx, 66, 24, 4.6, PAL.ink);
  stepDisc(ctx, 66, 24, 3.8, PAL.noodleRed);
  stepDisc(ctx, 66, 24, 2, PAL.paper);
  hangingLamp(ctx, 40, 10, PAL.lampGlow);
}

export function paintSailSm(ctx) {
  L(ctx, 28, 2, 28, 22, PAL.boardDark, 2.4);
  P(ctx, [[30.4, 4], [30.4, 20], [44, 20]], '#f2e3c2');
  P(ctx, [[25.6, 7], [25.6, 20], [16, 20]], PAL.rope);
  P(ctx, [[2, 21], [60, 21], [50, 32], [12, 32]], PAL.boardDark);
  R(ctx, 2, 21, 58, 2.4, PAL.boardLight);
  R(ctx, 2, 21, 58, 1.2, PAL.ink);
  stepDisc(ctx, 48, 17.4, 3.4, PAL.ink);
  stepDisc(ctx, 48, 17.4, 2.6, PAL.noodleRed);
  stepDisc(ctx, 48, 17.4, 1.4, PAL.paper);
}

export function paintNearBoat(ctx) {
  P(ctx, [[0, 16], [124, 16], [104, 38], [18, 38]], '#2c1e14');
  R(ctx, 0, 16, 124, 3.4, PAL.boardDark);
  R(ctx, 0, 16, 124, 1.2, PAL.ink);
  R(ctx, 30, 6, 22, 10, PAL.boardDark);
  inkBox(ctx, 30, 6, 22, 10);
  R(ctx, 30, 6, 22, 2, PAL.board);
  R(ctx, 58, 8, 12, 8, PAL.boardLight);
  inkBox(ctx, 58, 8, 12, 8);
  paintHeroCoil(ctx, 76, 12, 5);
  L(ctx, 86, 0, 86, 18, PAL.inkSoft, 3);
  paintHeroLantern(ctx, 80, 2, PAL.lampGlow);
  stepDisc(ctx, 44, 11, 4.6, PAL.boardDark);
  R(ctx, 39, 8.6, 10, 1.8, PAL.brassDark);
}

// A moored cargo skiff for the foreground water, 58x26: crates, a
// coil and a stern lantern - large edge dressing for the water band.
export function paintSkiff(ctx) {
  P(ctx, [[2, 12], [56, 12], [48, 24], [10, 24]], PAL.boardDark);
  R(ctx, 2, 12, 54, 3, PAL.boardLight);
  R(ctx, 2, 12, 54, 1.2, PAL.ink);
  R(ctx, 12, 4, 13, 9, PAL.boardLight);
  inkBox(ctx, 12, 4, 13, 9);
  R(ctx, 12, 4, 13, 2, PAL.boardDark);
  R(ctx, 27, 6, 10, 7, PAL.board);
  inkBox(ctx, 27, 6, 10, 7);
  paintHeroCoil(ctx, 43, 9, 4.6);
  R(ctx, 50, 2, 2, 10, PAL.inkSoft);
  paintHeroLantern(ctx, 45, 0, PAL.brassLight);
  stepLine(ctx, 6, 12, 2, 20, PAL.ropeDim, 1.6);
}

export function paintBuoy(ctx) {
  stepDisc(ctx, 7, 12, 6, PAL.ink);
  stepDisc(ctx, 7, 12, 5, PAL.boardDark);
  R(ctx, 1, 9.4, 12, 2, PAL.brassDark);
  R(ctx, 1, 14.4, 12, 2, PAL.brassDark);
  R(ctx, 6.2, 3, 1.6, 5, PAL.inkSoft);
  stepDisc(ctx, 7, 2.6, 2.8, PAL.ink);
  stepDisc(ctx, 7, 2.6, 2, PAL.noodleRed);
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
  ctx.strokeStyle = 'rgba(36,26,18,0.85)';
  ctx.lineWidth = 1.6;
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

// 9-slice panel sources, 24x24, 8px corners: 2px dark frame,
// banded fill, lit top edge, brass studs. Four styles, one family.
export function paintPanel(ctx, style) {
  const fills = {
    ink: ['#33241a', '#241a12', '#1d140d'],
    wood: [PAL.boardLight, PAL.board, '#7c4f2c'],
    brass: [PAL.brassLight, PAL.brass, '#c08f2e'],
    paper: ['#f7efda', PAL.paper, '#dcc9a0'],
  }[style];
  R(ctx, 0, 0, 24, 24, PAL.ink);
  R(ctx, 2, 2, 20, 20, fills[1]);
  R(ctx, 2, 2, 20, 6, fills[0]);
  R(ctx, 2, 16, 20, 6, fills[2]);
  R(ctx, 2, 2, 20, 1.4, 'rgba(255,246,216,0.4)');
  R(ctx, 2, 20.6, 20, 1.4, 'rgba(18,13,9,0.35)');
  for (const [sx, sy] of [[3, 3], [18, 3], [3, 18], [18, 18]]) {
    R(ctx, sx, sy, 3, 3, PAL.ink);
    R(ctx, sx + 1, sy + 1, 1.4, 1.4, PAL.brassLight);
  }
}

// The want bubble a customer carries: paper, ink outline, tail down.
export function paintBubble(ctx) {
  R(ctx, 0, 0, 20, 14, PAL.ink);
  R(ctx, 2, 2, 16, 10, PAL.paper);
  P(ctx, [[7, 13], [13, 13], [10, 17]], PAL.paper);
  P(ctx, [[6, 13], [14, 13], [10, 17.6]], PAL.ink);
  P(ctx, [[7.4, 13], [12.6, 13], [10, 16.6]], PAL.paper);
}

// The 8x8 icon set as explicit pixel maps: eight rows of eight
// palette letters, baked pixel for pixel - no arcs, a 1px ink
// silhouette on every mark. Good icons copy the hero props, so
// sign, want bubble and HUD tell the same story; at scale 2 they
// become the 16px sign icons.
const ICON_INK = {
  K: PAL.ink,
  W: PAL.paper,
  C: PAL.lampCore,
  G: PAL.brassLight,
  g: PAL.brassDark,
  R: PAL.noodleRed,
  r: PAL.noodleDark,
  T: PAL.rope,
  t: PAL.ropeDim,
  B: PAL.boardLight,
  b: PAL.boardDark,
  F: PAL.fog,
  P: PAL.waterPale,
  U: PAL.up,
  D: PAL.down,
  S: PAL.skin,
};

const ICON_MAPS = {
  coin: '..KKKK../.KGGGGK./KGgGGgGK/KGgGgGGK/KGgGGgGK/KGGgGGGK/.KGGGGK./..KKKK..',
  cal: '.K....K./KRRRRRRK/KRRRRRRK/KWWWWWWK/KWKWWKWK/KWWWWWWK/KWKWWKWK/KKKKKKKK',
  fog: '......../.KFFFFK./KFFFFFFK/.KFFFFK./KFFFFFFK/.KFFFFK./......../........',
  rain: '..KKKK../.KFFFFK./KFFFFFFK/.KKKKKK./.P..P.P./.P..P.P./..P..P../........',
  sun: '.G.GG.G./G.KGGK.G/.KGGGGK./GKGGGGKG/GKGGGGKG/.KGGGGK./G.KGGK.G/.G.GG.G.',
  gale: '......../KWWWWW../..KWWWW./KWWWW.../..KWWWW./KWWWWW../......../........',
  lamp: '...KK.../..KggK../.KGGGGK./KGGCCGGK/KGGCCGGK/.KGGGGK./..KggK../...KK...',
  noodle: '.W.W..K./.W.W.K../..K.K.../KRRRRRRK/KWgWWgWK/.KRRRRK./..KRRK../...KK...',
  coil: '..KKKK../.KTTTTK./KTKttKTK/KTtKKtTK/KTtKKtTK/KTKttKTK/.KTTTTK./..KKKK..',
  clerk: '.KKKKKK./KggggggK/.KSSSSK./.KSSSSK./KWWWWWWK/KRRRRRRK/KWWWWWWK/.KKKKKK.',
  crate: 'KKKKKKKK/KBBBBBBK/KBbBBbBK/KBBbbBBK/KBBbbBBK/KBbBBbBK/KBBBBBBK/KKKKKKKK',
  'arrow-up': '...KK.../..KUUK../.KUUUUK./KUUUUUUK/.KUUUUK./..KUUK../..KUUK../..KKKK..',
  'arrow-down': '..KKKK../..KDDK../..KDDK../.KDDDDK./KDDDDDDK/.KDDDDK./..KDDK../...KK...',
  'arrow-flat': '......../......../.KKKKKK./KttttttK/KttttttK/.KKKKKK./......../........',
  pause: '..KK.KK./..KW.KW./..KW.KW./..KW.KW./..KW.KW./..KW.KW./..KK.KK./........',
  play: '..K...../..KWK.../..KWWK../..KWWWK./..KWWK../..KWK.../..K...../........',
  snd: '...K..../..KWK..W/.KWWK.W./KWWWWK../KWWWWK../.KWWK.W./..KWK..W/...K....',
  mute: '...K..../..KWKD.D/.KWWK.D./KWWWWKD./KWWWWK.D/.KWWK.D./..KWKD.D/...K....',
  check: '......KK/.....KUK/....KUK./K..KUK../KUKUK.../.KUK..../..K...../........',
  cross: 'KK....KK/KDK..KDK/.KDKKDK./..KDDK../..KDDK../.KDKKDK./KDK..KDK/KK....KK',
  star: '...KK.../...KGK../KKKGGKKK/.KGGGGK./..KGGK../.KGGGGK./KGK..KGK/KK....KK',
};

export function paintIcon(ctx, name) {
  const map = ICON_MAPS[name];
  if (!map) return;
  const rows = map.split('/');
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const ink = ICON_INK[rows[y][x]];
      if (ink) R(ctx, x, y, 1, 1, ink);
    }
  }
}
