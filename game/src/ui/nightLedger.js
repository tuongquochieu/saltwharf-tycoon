// The night ledger board: the day's reckoning as a physical plaque
// over the darkened pier. It complements the HTML ledger rather than
// copying it - big net figure, icon-paired cause rows, segment
// bought/refused bars, profit-history bars around a zero line, the
// money-to-goal strip, and the two night decisions (rig the gangway,
// open tomorrow). Rows sit on a fixed 15px pitch so scale-2
// lettering always clears the row below; on lease-and-upgrade days
// the profit chart and the loss line give up room first.

import { plaque, rule } from './panel.js';
import { button } from './button.js';
import { blit, rect } from '../assets/atlas.js';
import { text, textBold, textWidth } from '../assets/font.js';
import { PAL, SEGMENT_COATS } from '../palette.js';
import { GOAL_MONEY, LAST_DAY } from '../pierSlots.js';
import { profitHistory, lossExplanation } from '../ledger.js';
import { hottestGood, tomorrowWeather } from '../weatherDemand.js';
import { UPGRADES, hasUpgrade } from '../upgrades.js';
import { weatherIcon } from './hud.js';
import { typeForGood } from '../stallCatalog.js';

function ledgerRow(ctx, x, y, icon, label, amount, color, note) {
  blit(ctx, 'ui/icon-' + icon, x, y, { scale: 2 });
  text(ctx, label, x + 20, y + 1, 2, PAL.paper);
  if (note) text(ctx, note, x + 126, y + 5, 1, PAL.down);
  const amountText = (amount < 0 ? '-' : '+') + Math.abs(amount);
  textBold(ctx, amountText, x + 288 - textWidth(amountText, 2), y + 1, 2, color);
}

// Three segment columns: coat chip, name, bought bar over refused
// bar, and the bought/refused counts - who actually paid today.
function segmentColumns(ctx, x, y, rec) {
  text(ctx, 'BOUGHT / REFUSED', x, y, 1, PAL.ropeDim);
  const seg = rec.bySegment || {};
  const ids = ['local', 'stroller', 'tourist'];
  const names = { local: 'LOCALS', stroller: 'STROLL', tourist: 'TOUR' };
  let scale = 10;
  for (const id of ids) {
    if (seg[id]) scale = Math.max(scale, seg[id].sold, seg[id].refused);
  }
  ids.forEach((id, i) => {
    const cx = x + i * 97;
    const sold = seg[id] ? seg[id].sold : 0;
    const refused = seg[id] ? seg[id].refused : 0;
    rect(ctx, cx, y + 8, 9, 9, SEGMENT_COATS[id]);
    rect(ctx, cx, y + 8, 9, 1.4, PAL.ink);
    text(ctx, names[id], cx + 12, y + 9, 1, PAL.paper);
    const counts = sold + '/' + refused;
    text(ctx, counts, cx + 90 - textWidth(counts, 1), y + 8, 1, PAL.rope);
    rect(ctx, cx, y + 18, Math.round(88 * (sold / scale)), 3, PAL.up);
    rect(ctx, cx, y + 23, Math.round(88 * (refused / scale)), 3, PAL.down);
  });
}

function profitBars(ctx, state, x, y, chartH) {
  const { rows, scale } = profitHistory(state, 10);
  text(ctx, 'PROFIT HISTORY', x, y, 1, PAL.rope);
  if (rows.length > 0) {
    const last = rows[rows.length - 1];
    const tag = (last.net < 0 ? '-' : '+') + Math.abs(last.net);
    text(ctx, tag, x + 288 - textWidth(tag, 1), y, 1, last.net < 0 ? PAL.down : PAL.up);
  }
  const zeroY = y + 8 + Math.round(chartH * 0.55);
  rect(ctx, x + 2, zeroY, 284, 1, PAL.ropeDim);
  if (rows.length === 0) {
    text(ctx, 'NO CLOSED DAYS YET', x + 2, zeroY - 10, 1, PAL.ropeDim);
    return;
  }
  const slot = Math.floor(284 / 10);
  const barW = slot - 6;
  rows.forEach((record, i) => {
    const bx = x + 4 + i * slot;
    const frac = Math.min(1, Math.abs(record.net) / scale);
    const barH = Math.max(2, Math.round(frac * (chartH * 0.5)));
    rect(ctx, bx, record.net < 0 ? zeroY + 1 : zeroY - barH, barW, barH, record.net < 0 ? PAL.down : PAL.up);
    rect(ctx, bx, record.net < 0 ? zeroY + 1 : zeroY - barH, barW, 1, 'rgba(255,246,216,0.35)');
    text(ctx, String(record.day), bx + 2, y + 10 + chartH, 1, PAL.ropeDim);
  });
}

export function drawLedgerPanel(ctx, state) {
  const rec = state.lastLedger;
  if (!rec) return;
  const x = 34;
  const y = 7;
  const w = 316;
  const h = 226;
  const ix = x + 14;
  const buttonsY = y + h - 24;
  plaque(ctx, x, y, w, h, 'wood');
  // Header: the day and its net, big enough to read across the room.
  textBold(ctx, 'DAY ' + rec.day, ix, y + 9, 3, PAL.paper);
  const netText = (rec.net < 0 ? '-' : '+') + Math.abs(rec.net);
  textBold(ctx, netText, ix + 288 - textWidth(netText, 4), y + 6, 4, rec.net < 0 ? PAL.down : PAL.up);
  text(ctx, 'NET', ix + 288 - textWidth(netText, 4) - 24, y + 24, 1, PAL.ropeDim);
  rule(ctx, ix, y + 32, 288, PAL.ropeDim);
  // Cause rows, each with its system icon at 16px.
  let ry = y + 38;
  ledgerRow(ctx, ix, ry, 'coin', 'SALES', rec.sales, PAL.up);
  ry += 17;
  ledgerRow(ctx, ix, ry, 'crate', 'STOCK', -rec.stockBought, PAL.paper);
  ry += 17;
  ledgerRow(ctx, ix, ry, 'noodle', 'SPOILAGE', -rec.spoilage, rec.spoilage > 0 ? PAL.down : PAL.paper, rec.spoiledBowls > 0 ? rec.spoiledBowls + ' BOWLS' : '');
  ry += 17;
  ledgerRow(ctx, ix, ry, 'clerk', 'WAGES', -rec.wages, PAL.paper);
  ry += 17;
  if (rec.leases > 0) {
    ledgerRow(ctx, ix, ry, 'cal', 'LEASES', -rec.leases, PAL.paper);
    ry += 17;
  }
  if (rec.upgrades > 0) {
    ledgerRow(ctx, ix, ry, 'star', 'UPGRADES', -rec.upgrades, PAL.paper);
    ry += 17;
  }
  // The explained-cause line rides only when the board has room; the
  // HTML ledger always carries it.
  if (ry + 9 + 26 + 30 + 15 <= buttonsY) {
    text(ctx, lossExplanation(rec), ix, ry + 1, 1, rec.net < 0 ? PAL.down : PAL.rope);
    ry += 10;
  }
  segmentColumns(ctx, ix, ry, rec);
  ry += 29;
  // Profit bars shrink on lease/upgrade days so the money line and
  // the buttons always keep their places.
  const chartH = Math.max(12, Math.min(24, buttonsY - 28 - (ry + 8)));
  profitBars(ctx, state, ix, ry, chartH);
  ry += 10 + chartH + 12;
  // Money against the goal.
  blit(ctx, 'ui/icon-coin', ix, ry - 1, { scale: 2 });
  textBold(ctx, 'MONEY $' + state.money, ix + 20, ry, 2, PAL.brassLight);
  const barX = ix + 150;
  rect(ctx, barX, ry + 3, 64, 8, PAL.inkSoft);
  rect(ctx, barX, ry + 3, Math.max(0, Math.min(64, Math.round((state.money / GOAL_MONEY) * 64))), 8, PAL.brass);
  text(ctx, 'GOAL $' + GOAL_MONEY, barX + 70, ry + 3, 1, PAL.rope);
  ry += 15;
  if (ry + 8 <= buttonsY) {
    const tmr = tomorrowWeather(state);
    blit(ctx, 'ui/icon-' + weatherIcon(tmr), ix, ry - 1);
    text(ctx, 'TMR ' + tmr + ' - STOCK ' + typeForGood(hottestGood(tmr)).sign, ix + 12, ry, 1, PAL.rope);
    const daysLeft = LAST_DAY - state.day;
    const need = GOAL_MONEY - state.money;
    const pace = need <= 0 ? 'GOAL IN HAND' : 'NEED $' + need + ' IN ' + daysLeft + 'D';
    text(ctx, pace, ix + 288 - textWidth(pace, 1), ry, 1, PAL.ropeDim);
  }
  // Night work: rig the gangway, then open tomorrow.
  const gangwayOwned = hasUpgrade(state, 'gangway', -1);
  button(ctx, state, ix, buttonsY, 150, 20, gangwayOwned ? 'ROPE GANGWAY OK' : 'ROPE GANGWAY $40', 'upgrade', 'gangway', {
    style: gangwayOwned ? 'brass' : 'wood',
    scale: 1,
    icon: 'coil',
    dim: !gangwayOwned && state.money < UPGRADES.gangway.cost,
  });
  button(ctx, state, ix + 158, buttonsY, 130, 20, 'NEXT DAY', 'nextDay', null, { style: 'brass', scale: 2 });
}
