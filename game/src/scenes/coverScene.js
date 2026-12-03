// The cover: composed key art, not a HUD screenshot.
// Full-bleed pier at fog-dusk filling the whole frame, the giant
// two-tone wordmark on a dark plate in the top-left corner, the
// three stalls fanned across the lower-middle with their signs above
// the roofs, the lantern row as the bright horizontal rhythm, want
// bubbles over the crowd, coins mid-arc, and the foreground water
// with its boats breaking the frame edge. One thin live strip along
// the bottom carries the real till, day and weather from the frozen
// state - poster, but every number is the game's own. The
// acceptance test is the 192x120 thumbnail: wordmark readable,
// three stall masses distinct, genre nameable in one glance.

import { drawScene } from '../drawPier.js';
import { plaque } from '../ui/panel.js';
import { rect } from '../assets/atlas.js';
import { text, textTwoTone, textWidth } from '../assets/font.js';
import { PAL } from '../palette.js';
import { GOAL_MONEY, LAST_DAY } from '../pierSlots.js';
import { weatherOnDay } from '../weatherDemand.js';

function drawWordmarkPlate(ctx) {
  const x = 6;
  const y = 2;
  const w = 352;
  const h = 60;
  plaque(ctx, x, y, w, h, 'ink');
  // Two-tone wordmark at cap height 42 logical pixels (84 device),
  // ink-outlined so it holds against the fog sky at thumbnail size.
  // The plate ends at y=62, clear of the stall signs below it.
  textTwoTone(ctx, 'SALT', 'WHARF', x + 10, y + 3, 6, PAL.paper, PAL.brassLight, PAL.inkDeep);
  ctx.fillStyle = PAL.brassDark;
  ctx.fillRect(x + 10, y + 47, w - 20, 1);
  text(ctx, 'PIER TYCOON', x + 11, y + 50, 1, PAL.rope);
  const trades = 'LAMPS - NOODLES - COILS';
  text(ctx, trades, x + w - 11 - textWidth(trades, 1), y + 50, 1, PAL.ropeDim);
}

// The one real strip: money, day, weather and goal progress read
// straight off the frozen state, on a dark band over the water.
function drawLiveStrip(ctx, state) {
  const y = 224;
  rect(ctx, 0, y, 384, 16, 'rgba(8,14,24,0.82)');
  ctx.fillStyle = PAL.brassDark;
  ctx.fillRect(0, y, 384, 1);
  const left = '$' + state.money + '  DAY ' + state.day + '/' + LAST_DAY + '  ' + weatherOnDay(state, state.day);
  text(ctx, left, 8, y + 5, 1, PAL.brassLight);
  const goal = 'GOAL $' + GOAL_MONEY;
  const gw = textWidth(goal, 1);
  text(ctx, goal, 384 - 8 - gw, y + 5, 1, PAL.rope);
  const barX = 384 - 16 - gw - 66;
  rect(ctx, barX, y + 5, 58, 6, PAL.inkSoft);
  rect(ctx, barX, y + 5, Math.max(0, Math.min(58, Math.round((state.money / GOAL_MONEY) * 58))), 6, PAL.brass);
}

export function drawCover(ctx, state) {
  drawScene(ctx, state, 'cover');
  drawWordmarkPlate(ctx);
  drawLiveStrip(ctx, state);
}
