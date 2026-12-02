// titleCard.js — the painted SALTWHARF sign at dawn, and the two ways a run
// can end: the goal reached, or the lease gone.

import { drawTextCentered, drawTextCenteredShadowed } from './bitmapFont.js';
import { PAL, drawPlaque, drawButton } from './drawPlaque.js';
import { drawScene } from './drawPier.js';
import { GOAL_MONEY, LAST_DAY } from './pierSlots.js';

export function drawTitle(ctx, state) {
  drawScene(ctx, state, 'title');
  // The big painted sign on two posts standing clear of the berths.
  ctx.fillStyle = PAL.boardDark;
  ctx.fillRect(28, 70, 6, 82);
  ctx.fillRect(350, 70, 6, 82);
  drawPlaque(ctx, 36, 16, 312, 58, 'wood');
  drawTextCenteredShadowed(ctx, 'SALTWHARF', 192, 22, 5, PAL.paper, PAL.ink);
  drawTextCentered(ctx, 'A PIER TYCOON', 192, 59, 2, PAL.brassLight);
  // Goal plaque.
  drawPlaque(ctx, 60, 80, 264, 17, 'brass');
  drawTextCentered(ctx, 'REACH $' + GOAL_MONEY + ' BY DAY ' + LAST_DAY, 192, 83, 2, PAL.ink);
  // The way in.
  drawButton(ctx, state, 108, 102, 168, 24, 'LEASE A BERTH', 'startGame', null, { brass: true, scale: 2 });
  drawTextCentered(ctx, 'CLICK A BERTH - SET PRICES - MIND THE WEATHER', 192, 222, 1, PAL.rope);
  drawTextCentered(ctx, 'FOG SELLS LAMPS - RAIN SELLS NOODLES - CLEAR SELLS COILS', 192, 231, 1, PAL.ropeDim);
}

export function drawEndCard(ctx, state) {
  drawScene(ctx, state, 'night');
  const won = state.screen === 'win';
  const x = 62;
  const y = 44;
  const w = 260;
  const h = 150;
  drawPlaque(ctx, x, y, w, h, 'wood');
  if (won) {
    drawTextCenteredShadowed(ctx, 'GOAL REACHED!', 192, y + 16, 3, PAL.brassLight, PAL.ink);
    drawTextCentered(ctx, 'THE PIER IS YOURS', 192, y + 44, 2, PAL.paper);
  } else {
    drawTextCenteredShadowed(ctx, 'THE LEASE IS GONE', 192, y + 16, 3, PAL.down, PAL.ink);
    drawTextCentered(ctx, state.loseReason, 192, y + 44, 1, PAL.paper);
  }
  drawTextCentered(ctx, 'MONEY $' + state.money, 192, y + 66, 3, won ? PAL.up : PAL.paper);
  drawTextCentered(ctx, 'ON DAY ' + state.day + ' OF ' + LAST_DAY, 192, y + 90, 1, PAL.rope);
  if (state.lastLedger) {
    const rec = state.lastLedger;
    drawTextCentered(
      ctx,
      'LAST DAY: SALES ' + rec.sales + '  SPOILAGE ' + rec.spoilage + '  WAGES ' + rec.wages,
      192,
      y + 104,
      1,
      PAL.ropeDim,
    );
  }
  drawButton(ctx, state, 132, y + 118, 120, 22, 'PLAY AGAIN', 'restart', null, { brass: true, scale: 2 });
}
