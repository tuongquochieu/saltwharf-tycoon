// The panel kit: 9-slice frames cut from the atlas, in four styles
// (ink, wood, brass, paper) of one family. Corners stay crisp at any
// size; edges and centres stretch. Every plaque, modal and ledger
// board on the pier is built from panel9 - no loose rectangles with
// ad-hoc gradients, so the chrome reads as one shipped product.

import { blitSlice, rect } from '../assets/atlas.js';
import { PAL, UI } from '../palette.js';

const CORNER = 8; // logical pixels of un-stretched corner

// Draw a 9-slice panel. style: 'ink' | 'wood' | 'brass' | 'paper'.
export function panel9(ctx, style, x, y, w, h) {
  const name = 'ui/panel-' + style;
  const c = CORNER;
  const mid = 24 - c * 2; // stretchable middle of the 24px source
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  // Corners.
  blitSlice(ctx, name, 0, 0, c, c, ix, iy, c, c);
  blitSlice(ctx, name, c + mid, 0, c, c, ix + iw - c, iy, c, c);
  blitSlice(ctx, name, 0, c + mid, c, c, ix, iy + ih - c, c, c);
  blitSlice(ctx, name, c + mid, c + mid, c, c, ix + iw - c, iy + ih - c, c, c);
  // Edges.
  blitSlice(ctx, name, c, 0, mid, c, ix + c, iy, iw - c * 2, c);
  blitSlice(ctx, name, c, c + mid, mid, c, ix + c, iy + ih - c, iw - c * 2, c);
  blitSlice(ctx, name, 0, c, c, mid, ix, iy + c, c, ih - c * 2);
  blitSlice(ctx, name, c + mid, c, c, mid, ix + iw - c, iy + c, c, ih - c * 2);
  // Centre.
  blitSlice(ctx, name, c, c, mid, mid, ix + c, iy + c, iw - c * 2, ih - c * 2);
}

// A plaque: panel9 plus a hard offset shadow so it sits on the world
// like a physical board (never a blurred shadow).
export function plaque(ctx, x, y, w, h, style) {
  rect(ctx, x + 2, y + 3, w, h, 'rgba(10,8,6,0.35)');
  panel9(ctx, style, x, y, w, h);
}

// The modal scrim: a flat ink wash over the world so a notice reads
// as a card held up in front of the pier, edges still visible.
export function scrim(ctx, alpha) {
  ctx.globalAlpha = alpha === undefined ? 0.5 : alpha;
  rect(ctx, 0, 0, 384, 240, '#0a0c14');
  ctx.globalAlpha = 1;
}

// A thin divider rule inside a panel.
export function rule(ctx, x, y, w, color) {
  rect(ctx, x, y, w, 1, color || PAL.ropeDim);
}

export { PAL, UI };
