// The painted SALTWHARF sign at dawn, and the two ways a run can end.
// The title scene shows the empty berths with their lease costs on the
// posts, so the first decision of the game is readable before play.

import { drawTextCentered, drawTextCenteredShadowed } from './bitmapFont.js';
import { PAL, drawPlaque, drawButton } from './drawPlaque.js';
import { drawScene } from './drawPier.js';
import { GOAL_MONEY, LAST_DAY } from './pierSlots.js';

export function drawTitle(ctx, state) {
  drawScene(ctx, state, 'title');
  ctx.fillStyle = PAL.boardDark;
  ctx.fillRect(28, 70, 6, 82);
  ctx.fillRect(350, 70, 6, 82);
  drawPlaque(ctx, 24, 14, 336, 64, 'wood');
  drawTextCentered(ctx, 'SALTWHARF', 194, 20, 6, PAL.ink);
  drawTextCentered(ctx, 'SALTWHARF', 192, 18, 6, PAL.paper);
  drawTextCentered(ctx, 'A PIER TYCOON', 192, 63, 2, PAL.brassLight);
  drawPlaque(ctx, 60, 86, 264, 17, 'brass');
  drawTextCentered(ctx, 'REACH $' + GOAL_MONEY + ' BY DAY ' + LAST_DAY, 192, 89, 2, PAL.ink);
  drawButton(ctx, state, 108, 110, 168, 24, 'LEASE A BERTH', 'startGame', null, { brass: true, scale: 2 });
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
