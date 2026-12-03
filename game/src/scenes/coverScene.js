// The cover: composed key art, not a HUD screenshot.
// Full-bleed pier at fog-dusk, the wordmark on a dark plate in the
// top-left corner (SALT paper, WHARF gold, hard ink outline), the
// three stalls fanned across the lower-middle with their signs above
// the roofs, the lantern row as the bright horizontal rhythm, want
// bubbles over the crowd, coins mid-arc, and the foreground water
// with its boats breaking the frame edge. No stat bar, no bottom
// banner, nothing over the stalls. The acceptance test is the
// 192x120 thumbnail: wordmark readable, three stall masses distinct,
// genre nameable in one glance.

import { drawScene } from '../drawPier.js';
import { plaque } from '../ui/panel.js';
import { text, textTwoTone, textWidth } from '../assets/font.js';
import { PAL } from '../palette.js';

function drawWordmarkPlate(ctx) {
  const x = 8;
  const y = 8;
  const w = 292;
  const h = 50;
  plaque(ctx, x, y, w, h, 'ink');
  // Two-tone wordmark at cap height 35 logical pixels (70 device),
  // ink-outlined so it holds against the fog sky at thumbnail size.
  // The plate ends at y=58, four pixels clear of the stall signs.
  textTwoTone(ctx, 'SALT', 'WHARF', x + 8, y + 4, 5, PAL.paper, PAL.brassLight, PAL.inkDeep);
  ctx.fillStyle = PAL.brassDark;
  ctx.fillRect(x + 8, y + 39, w - 16, 1);
  text(ctx, 'PIER TYCOON', x + 9, y + 42, 1, PAL.rope);
  const trades = 'LAMPS - NOODLES - COILS';
  text(ctx, trades, x + w - 9 - textWidth(trades, 1), y + 42, 1, PAL.ropeDim);
}

export function drawCover(ctx, state) {
  drawScene(ctx, state, 'cover');
  drawWordmarkPlate(ctx);
}
