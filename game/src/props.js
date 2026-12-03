// The pier's furniture: bunting over the boards, lantern strings,
// crates and barrels between the berths, boats riding the chop.
// Everything is an atlas blit; ropes are stepped segment runs so the
// sag curves land on whole pixels. Density is the point - a working
// wharf is cluttered, and the clutter fills the frame at poster size.

import { blit, rect } from './assets/atlas.js';
import { PAL } from './palette.js';
import { lampHalo, lightPool } from './lighting.js';

const POSTS = [12, 130, 252, 370];

// A sagging rope between two points, drawn as snapped segments along
// a quadratic curve. Returns the curve points for hanging things on.
function rope(ctx, x1, y1, x2, y2, sag, color) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + sag;
  const points = [];
  let px = x1;
  let py = y1;
  for (let i = 1; i <= 14; i += 1) {
    const t = i / 14;
    const x = Math.round((1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2);
    const y = Math.round((1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
    points.push([x, y]);
    px = x;
    py = y;
  }
  return points;
}

export function drawPosts(ctx) {
  for (const px of POSTS) {
    blit(ctx, 'prop/post', px - 3, 48);
  }
}

// Pennant bunting strung between the post tops, behind the stall
// signs. Flags flutter on a stepped sway.
export function drawBunting(ctx, state) {
  const sway = ((state.tick >> 3) % 3) - 1;
  for (let s = 0; s < POSTS.length - 1; s += 1) {
    const points = rope(ctx, POSTS[s] + 5, 56, POSTS[s + 1] + 2, 56, 9 + sway, PAL.ropeDim);
    points.forEach(([fx, fy], i) => {
      if (i % 2 === 0) blit(ctx, 'prop/flag' + ((i + s * 3) % 5), fx - 4, fy);
    });
  }
}

// Lanterns on sagging ropes in front of the stall awnings: the
// bright horizontal rhythm that carries the cover. Each lantern
// throws a halo and a pool of light on the boards below.
export function drawLanternStrings(ctx, state, level) {
  const spans = [[16, 130], [134, 252], [256, 370]];
  for (const [x1, x2] of spans) {
    const points = rope(ctx, x1, 92, x2, 92, 11, PAL.ropeDim);
    points.forEach(([lx, ly], i) => {
      if (i % 2 !== 0) return;
      rect(ctx, lx, ly, 1, 3, PAL.inkSoft);
      lampHalo(ctx, lx + 1, ly + 7, 11, level);
      blit(ctx, i % 4 === 0 ? 'prop/lantern-b' : 'prop/lantern-a', lx - 2, ly + 2);
      lightPool(ctx, lx + 1, 156, 17, level * 0.75);
    });
  }
}

// Cargo waiting between and in front of the berths: crate stacks,
// barrels, baskets of each good, a handcart at the pier's end.
// r6: bigger stacks and deck coils - cargo at hero scale, placed in
// the gaps so the stalls keep their quiet space.
export function drawCargo(ctx) {
  for (const gx of [116, 244]) {
    blit(ctx, 'prop/crate', gx, 139);
    blit(ctx, 'prop/crate-sm', gx + 2, 129);
    blit(ctx, 'prop/crate', gx + 13, 140);
    blit(ctx, 'prop/barrel', gx + 28, 140);
    blit(ctx, 'prop/barrel', gx + 36, 142);
  }
  blit(ctx, 'prop/coil-lg', 121, 130);
  blit(ctx, 'prop/rope-pile', 226, 143);
  blit(ctx, 'prop/basket-lamp', 100, 140);
  blit(ctx, 'prop/basket-noodle', 232, 140);
  blit(ctx, 'prop/basket-coil', 346, 140);
  blit(ctx, 'prop/cart', 352, 128);
  blit(ctx, 'prop/barrel', 8, 141);
  blit(ctx, 'prop/crate-sm', 20, 142);
}

// Boats on the foreground water: a big sailboat left, a smaller one
// cropped by the right frame edge, the near hull cropped bottom-left
// so the world feels larger than the viewport, a moored cargo skiff
// and a buoy. Large shapes only - the water band stays quiet.
export function drawBoats(ctx, state, mode) {
  const bobA = Math.round(Math.sin(state.tick * 0.06) * 1.3);
  const bobB = Math.round(Math.sin(state.tick * 0.06 + 2) * 1.2);
  blit(ctx, 'boat/sail-lg', 26, 196 + bobA);
  blit(ctx, 'boat/sail-sm', 332, 214 + bobB);
  blit(ctx, 'boat/near', -18, 206 + bobB);
  blit(ctx, 'boat/skiff', 196, 198 + bobA);
  blit(ctx, 'boat/buoy', 360, 186 + bobA);
  if (mode === 'play' || mode === 'cover') {
    lampHalo(ctx, 68, 202 + bobA, 9, 0.7);
    lampHalo(ctx, 248, 200 + bobA, 9, 0.6);
  }
}

// The rope gangway along the deck edge, rigged by its upgrade.
export function drawGangway(ctx) {
  rect(ctx, 2, 144, 380, 2, PAL.rope);
  for (let x = 10; x < 384; x += 18) rect(ctx, x, 146, 1, 4, PAL.ropeDim);
}
