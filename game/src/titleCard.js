// The painted SALTWHARF sign at dawn, and the two ways a run can end.
// The title scene shows the empty berths with their lease boards on
// the posts, so the first decision of the game is readable before
// play: the sign hangs high, the goal and the start button sit in
// the sky band, and nothing covers the three lease boards. The name
// is set two-tone with a hard outline - harbour-sign lettering,
// paper and brass - under a string of lit lanterns.

import { blit, rect } from './assets/atlas.js';
import { text, textCentered, textCenteredShadowed, textTwoTone, textWidth } from './assets/font.js';
import { plaque } from './ui/panel.js';
import { button } from './ui/button.js';
import { PAL } from './palette.js';
import { drawScene } from './drawPier.js';
import { lampHalo } from './lighting.js';
import { GOAL_MONEY, LAST_DAY } from './pierSlots.js';
import { featureCountsLine } from './featureCounts.js';

function drawLanternRow(ctx, state, y) {
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(30, y - 6);
  ctx.quadraticCurveTo(192, y + 6, 354, y - 6);
  ctx.stroke();
  const frames = ['prop/lantern-red', 'prop/lantern-b', 'prop/lantern-a'];
  for (let i = 0; i < 11; i += 1) {
    const t = i / 10;
    const lx = Math.round((1 - t) * (1 - t) * 30 + 2 * (1 - t) * t * 192 + t * t * 354);
    const ly = Math.round((1 - t) * (1 - t) * (y - 6) + 2 * (1 - t) * t * (y + 6) + t * t * (y - 6));
    const sway = ((state.tick >> 3) + i) % 3 - 1;
    lampHalo(ctx, lx + sway, ly + 7, 11, 0.8);
    blit(ctx, frames[i % frames.length], lx - 3 + sway, ly + 1);
  }
}

export function drawTitle(ctx, state) {
  drawScene(ctx, state, 'title');
  // Sign posts, then the board they carry. The stack is sized so the
  // start button clears the centre lease board by two pixels.
  rect(ctx, 28, 60, 6, 92, PAL.boardDark);
  rect(ctx, 350, 60, 6, 92, PAL.boardDark);
  plaque(ctx, 44, 6, 296, 56, 'wood');
  const wordW = textWidth('SALTWHARF', 5);
  textTwoTone(ctx, 'SALT', 'WHARF', Math.round(192 - wordW / 2), 11, 5, PAL.paper, PAL.brassLight, PAL.inkDeep);
  textCentered(ctx, 'A PIER TYCOON', 192, 49, 1, PAL.paper);
  drawLanternRow(ctx, state, 68);
  plaque(ctx, 60, 84, 264, 18, 'brass');
  textCentered(ctx, 'REACH $' + GOAL_MONEY + ' BY DAY ' + LAST_DAY, 192, 87, 2, PAL.ink);
  button(ctx, state, 108, 106, 168, 20, 'LEASE A BERTH', 'startGame', null, { style: 'brass', scale: 2 });
  // The two rules of the harbour, on a dark strip over the water,
  // with the systems inventory counted from the modules themselves.
  rect(ctx, 0, 211, 384, 29, 'rgba(10,16,30,0.55)');
  textCentered(ctx, 'CLICK A BERTH - SET PRICES - MIND THE WEATHER', 192, 214, 1, PAL.rope);
  textCentered(ctx, 'FOG SELLS LAMPS - RAIN SELLS NOODLES - CLEAR SELLS COILS', 192, 223, 1, PAL.ropeDim);
  textCentered(ctx, featureCountsLine(), 192, 232, 1, PAL.brassLight);
}

export function drawEndCard(ctx, state) {
  drawScene(ctx, state, 'night');
  const won = state.screen === 'win';
  const x = 62;
  const y = 44;
  const w = 260;
  const h = 150;
  plaque(ctx, x, y, w, h, 'wood');
  if (won) {
    blit(ctx, 'ui/icon-star', 188, y + 8, { scale: 2 });
    textCenteredShadowed(ctx, 'GOAL REACHED!', 192, y + 28, 3, PAL.brassLight, PAL.ink);
    textCentered(ctx, 'THE PIER IS YOURS', 192, y + 52, 2, PAL.paper);
  } else {
    textCenteredShadowed(ctx, 'THE LEASE IS GONE', 192, y + 16, 3, PAL.down, PAL.ink);
    textCentered(ctx, state.loseReason, 192, y + 44, 1, PAL.paper);
  }
  textCentered(ctx, 'MONEY $' + state.money, 192, y + 70, 3, won ? PAL.up : PAL.paper);
  textCentered(ctx, 'ON DAY ' + state.day + ' OF ' + LAST_DAY, 192, y + 94, 1, PAL.rope);
  if (state.lastLedger) {
    const rec = state.lastLedger;
    textCentered(
      ctx,
      'LAST DAY: SALES ' + rec.sales + '  SPOILAGE ' + rec.spoilage + '  WAGES ' + rec.wages,
      192,
      y + 106,
      1,
      PAL.ropeDim,
    );
  }
  button(ctx, state, 132, y + 118, 120, 22, 'PLAY AGAIN', 'restart', null, { style: 'brass', scale: 2 });
}
