// The painted SALTWHARF sign at dawn, and the two ways a run can end.
// The title scene shows the empty berths with their lease costs on the
// posts, so the first decision of the game is readable before play.
// The name is set two-tone with a hard outline - harbour-sign
// lettering, brass over paper - under a string of lit lanterns.

import { drawText, drawTextCentered, drawTextCenteredShadowed, textWidth } from './bitmapFont.js';
import { featureCountsLine } from './featureCounts.js';
import { PAL, drawPlaque, drawButton } from './drawPlaque.js';
import { drawScene } from './drawPier.js';
import { lampHalo } from './lighting.js';
import { GOAL_MONEY, LAST_DAY } from './pierSlots.js';

// Two-tone display lettering: dark outline pass, brass body, paper
// top-light. Reads at thumbnail size the way painted harbour signs do.
function drawTitleWord(ctx, text, centerX, y, scale) {
  const x = centerX - textWidth(text, scale) / 2;
  for (const [dx, dy] of [[-scale, 0], [scale, 0], [0, -scale], [0, scale], [-scale, scale], [scale, scale]]) {
    drawText(ctx, text, x + dx, y + dy, scale, PAL.ink);
  }
  drawText(ctx, text, x, y, scale, PAL.brass);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - scale, y, textWidth(text, scale) + scale * 2, scale * 3.4);
  ctx.clip();
  drawText(ctx, text, x, y, scale, PAL.brassLight);
  ctx.restore();
}

function drawLanternRow(ctx, state, y) {
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(30, y - 6);
  ctx.quadraticCurveTo(192, y + 6, 354, y - 6);
  ctx.stroke();
  const colors = ['#d94f30', '#f0c14a', '#2fa8a0', '#f6d67c', '#9a5fb0'];
  for (let i = 0; i < 11; i += 1) {
    const t = i / 10;
    const lx = (1 - t) * (1 - t) * 30 + 2 * (1 - t) * t * 192 + t * t * 354;
    const ly = (1 - t) * (1 - t) * (y - 6) + 2 * (1 - t) * t * (y + 6) + t * t * (y - 6);
    const sway = Math.sin(state.tick * 0.05 + i * 1.4) * 1.2;
    lampHalo(ctx, lx + sway, ly + 7, 12, 0.8, i % 2 === 0);
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillRect(lx + sway - 0.8, ly, 1.6, 3);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(lx + sway, ly + 7, 4.6, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,0.85)';
    ctx.fillRect(lx + sway - 1, ly + 4.6, 2, 4.6);
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillRect(lx + sway - 2.4, ly + 1.6, 4.8, 1.4);
    ctx.fillRect(lx + sway - 2.4, ly + 12, 4.8, 1.4);
  }
}

export function drawTitle(ctx, state) {
  drawScene(ctx, state, 'title');
  ctx.fillStyle = PAL.boardDark;
  ctx.fillRect(28, 70, 6, 82);
  ctx.fillRect(350, 70, 6, 82);
  drawPlaque(ctx, 24, 14, 336, 64, 'wood');
  drawTitleWord(ctx, 'SALTWHARF', 192, 20, 6);
  drawTextCenteredShadowed(ctx, 'A PIER TYCOON', 192, 63, 2, PAL.paper, PAL.ink);
  drawLanternRow(ctx, state, 84);
  drawPlaque(ctx, 60, 94, 264, 17, 'brass');
  drawTextCentered(ctx, 'REACH $' + GOAL_MONEY + ' BY DAY ' + LAST_DAY, 192, 97, 2, PAL.ink);
  drawButton(ctx, state, 108, 116, 168, 24, 'LEASE A BERTH', 'startGame', null, { brass: true, scale: 2 });
  drawTextCentered(ctx, featureCountsLine(), 192, 213, 1, PAL.brassLight);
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
