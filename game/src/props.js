// The pier's furniture: bunting over the boards, lantern strings,
// crates and barrels between the berths, boats riding the chop.
// Density is the point - a working wharf is cluttered, and the
// clutter is what makes the frame feel full at poster size.

import { PAL } from './drawPlaque.js';
import { lampHalo, lightPool } from './lighting.js';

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

function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w || 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

const FLAG_COLORS = ['#d94f30', '#f0c14a', '#2fa8a0', '#e4d4b0', '#9a5fb0'];

// Pennant bunting strung between the pier posts, fluttering harder
// when the gale picks up.
export function drawBunting(ctx, state, level) {
  const posts = [12, 130, 252, 370];
  const sway = Math.sin(state.tick * 0.1) * 1.6;
  for (let s = 0; s < posts.length - 1; s += 1) {
    const x1 = posts[s] + 4;
    const x2 = posts[s + 1];
    const mx = (x1 + x2) / 2;
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, 86);
    ctx.quadraticCurveTo(mx, 98 + sway, x2, 86);
    ctx.stroke();
    for (let i = 1; i < 9; i += 1) {
      const t = i / 9;
      const fx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
      const fy = (1 - t) * (1 - t) * 86 + 2 * (1 - t) * t * (98 + sway) + t * t * 86;
      const color = FLAG_COLORS[(i + s * 3) % FLAG_COLORS.length];
      poly(ctx, [[fx - 3.4, fy], [fx + 3.4, fy], [fx + sway * 0.4, fy + 6.4]], color);
    }
  }
  void level;
}

// Lanterns on sagging ropes between the posts, each with its halo
// and a pool of light on the boards below.
export function drawLanternStrings(ctx, state, level) {
  const spans = [[16, 130], [134, 252], [256, 370]];
  for (const [x1, x2] of spans) {
    const mx = (x1 + x2) / 2;
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, 120);
    ctx.quadraticCurveTo(mx, 133, x2, 120);
    ctx.stroke();
    for (let i = 1; i < 8; i += 1) {
      const t = i / 8;
      const lx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
      const ly = (1 - t) * (1 - t) * 120 + 2 * (1 - t) * t * 133 + t * t * 120;
      line(ctx, lx, ly, lx, ly + 3, PAL.inkSoft, 1);
      lampHalo(ctx, lx, ly + 6, 11, level, i % 2 === 0);
      rect(ctx, lx - 2.4, ly + 3.4, 4.8, 5.2, i % 2 ? '#f6d67c' : '#f0c14a');
      rect(ctx, lx - 1, ly + 4.4, 2, 3.2, '#fff6d8');
      rect(ctx, lx - 2.8, ly + 2.6, 5.6, 1.2, PAL.inkSoft);
      lightPool(ctx, lx, 156, 17, level * 0.8);
    }
  }
}

function drawCrate(ctx, x, y, s) {
  rect(ctx, x, y, 13 * s, 12 * s, PAL.boardLight);
  rect(ctx, x, y, 13 * s, 2 * s, PAL.boardDark);
  rect(ctx, x, y + 10 * s, 13 * s, 2 * s, PAL.boardDark);
  line(ctx, x, y, x + 13 * s, y + 12 * s, PAL.boardDark, 1.2);
  line(ctx, x + 13 * s, y, x, y + 12 * s, PAL.boardDark, 1.2);
}

function drawBarrel(ctx, x, y, s) {
  disc(ctx, x, y, 5.5 * s, PAL.boardDark);
  rect(ctx, x - 5.5 * s, y - 2.5 * s, 11 * s, 1.8 * s, PAL.brassDark);
  rect(ctx, x - 5.5 * s, y + 2.5 * s, 11 * s, 1.8 * s, PAL.brassDark);
  disc(ctx, x - 1.6 * s, y - 1.6 * s, 1.6 * s, 'rgba(255,246,216,0.35)');
}

function drawBasket(ctx, x, y, good) {
  poly(ctx, [[x, y], [x + 13, y], [x + 10.6, y + 8], [x + 2.4, y + 8]], PAL.boardDark);
  rect(ctx, x - 1, y - 1.6, 15, 2.2, PAL.boardLight);
  if (good === 'lamp') {
    disc(ctx, x + 4, y - 2.4, 2.4, PAL.lampGlow);
    disc(ctx, x + 9, y - 2.4, 2.4, PAL.brassLight);
  } else if (good === 'noodle') {
    disc(ctx, x + 6.5, y - 2, 3.4, PAL.paper);
    rect(ctx, x + 3, y - 4.4, 1.4, 3, PAL.paper);
    rect(ctx, x + 9, y - 4.4, 1.4, 3, PAL.paper);
  } else {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x + 6.5, y - 2, 3.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Cargo waiting between the berths: crate stacks, barrels, baskets of
// goods, a handcart - the working clutter of a wharf.
export function drawCargo(ctx, state) {
  for (const gx of [120, 244]) {
    drawCrate(ctx, gx, 140, 1);
    drawCrate(ctx, gx + 3, 129, 0.82);
    drawBarrel(ctx, gx + 22, 145, 1);
    drawBarrel(ctx, gx + 30, 147, 0.8);
  }
  drawBasket(ctx, 104, 144, 'lamp');
  drawBasket(ctx, 228, 144, 'noodle');
  drawBasket(ctx, 352, 144, 'coil');
  // A handcart parked at the pier's right end.
  rect(ctx, 356, 138, 20, 3, PAL.boardDark);
  rect(ctx, 358, 128, 15, 10, PAL.board);
  rect(ctx, 358, 128, 15, 2, PAL.boardLight);
  disc(ctx, 360, 146, 3.4, PAL.inkSoft);
  disc(ctx, 373, 146, 3.4, PAL.inkSoft);
  line(ctx, 356, 139, 348, 146, PAL.boardDark, 2);
  void state;
}

function drawSailboat(ctx, state, mode, x, y, s, sailColor) {
  const bob = Math.sin(state.tick * 0.06 + x) * 1.3;
  const yy = y + bob;
  line(ctx, x, yy - 24 * s, x, yy + 5 * s, PAL.boardDark, 3 * s);
  poly(ctx, [[x + 2 * s, yy - 22 * s], [x + 2 * s, yy + 2 * s], [x + 18 * s, yy + 2 * s]], sailColor);
  poly(ctx, [[x - 2 * s, yy - 18 * s], [x - 2 * s, yy + 2 * s], [x - 13 * s, yy + 2 * s]], sailColor === PAL.rope ? '#d9c9a3' : sailColor);
  poly(ctx, [[x - 34 * s, yy + 4 * s], [x + 38 * s, yy + 4 * s], [x + 28 * s, yy + 16 * s], [x - 24 * s, yy + 16 * s]], PAL.boardDark);
  rect(ctx, x - 34 * s, yy + 4 * s, 72 * s, 3 * s, PAL.boardLight);
  rect(ctx, x - 18 * s, yy - 4 * s, 12 * s, 8 * s, PAL.board);
  rect(ctx, x - 5 * s, yy - 6 * s, 10 * s, 10 * s, PAL.boardLight);
  disc(ctx, x + 24 * s, yy, 4.4 * s, PAL.noodleRed);
  disc(ctx, x + 24 * s, yy, 2.4 * s, PAL.paper);
  ctx.fillStyle = mode === 'night' ? 'rgba(239,230,207,0.18)' : 'rgba(255,246,216,0.35)';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(x - 26 * s + i * 13 * s + Math.sin(state.tick * 0.08 + i) * 2, yy + 20 * s + (i % 2) * 3, 9 * s, 1.8);
  }
}

export function drawBoats(ctx, state, mode) {
  drawSailboat(ctx, state, mode, 62, 204, 1, mode === 'night' ? '#8a7a5c' : PAL.rope);
  drawSailboat(ctx, state, mode, 316, 218, 0.72, mode === 'night' ? '#6e6250' : '#f2e3c2');
  // A moored barrel buoy bobbing at the right edge.
  const bx = 366 + Math.sin(state.tick * 0.05) * 2;
  const bob = Math.sin(state.tick * 0.06 + 2) * 1.2;
  disc(ctx, bx, 196 + bob, 6, PAL.boardDark);
  rect(ctx, bx - 6, 193.5 + bob, 12, 2, PAL.brassDark);
  rect(ctx, bx - 6, 198.5 + bob, 12, 2, PAL.brassDark);
  disc(ctx, bx, 188 + bob, 2.6, PAL.noodleRed);
}
