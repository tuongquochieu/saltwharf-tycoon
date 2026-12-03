// Every rectangle on the pier is a physical object.
// Brass money plaques, painted price tags, demand chips and the big
// night ledger are drawn here and register their own canvas clicks.
// The fine print (segment legend, forecast strip, stall cards) lives
// in the HTML panels beside the canvas; the canvas keeps the numbers
// a player must read at a glance: money, day, weather, prices.

import { drawText, drawTextCentered, textWidth } from './bitmapFont.js';
import { stallType } from './stallCatalog.js';
import { GOAL_MONEY, LAST_DAY, stockOf, shelfCapOf } from './pierSlots.js';
import { priceTagRect } from './priceTags.js';
import { UPGRADES, hasUpgrade } from './upgrades.js';
import { demandArrow, tomorrowWeather, weatherOnDay, hottestGood } from './weatherDemand.js';
import { profitHistory, lossExplanation, paceLine } from './ledger.js';
import { spoilageLine } from './spoilage.js';
import { phaseName } from './dayClock.js';

export const PAL = {
  ink: '#1b1714',
  inkSoft: '#241a12',
  board: '#9c6238',
  boardDark: '#6e452a',
  boardLight: '#c08a4e',
  rope: '#e4d4b0',
  ropeDim: '#c9b183',
  brass: '#e8b23e',
  brassLight: '#ffd968',
  brassDark: '#9a742a',
  waterDeep: '#123a52',
  waterLight: '#2f7d8c',
  fog: '#d5dde2',
  noodleRed: '#d94f30',
  noodleDark: '#8f2f22',
  lampGlow: '#ffe9a3',
  skyDay: '#8fc3d9',
  skyDawn: '#e9b07c',
  skyDusk: '#d98a5f',
  skyNight: '#16283e',
  skyFog: '#b9c6cc',
  skyRain: '#6f8fa3',
  skyGale: '#7d8b96',
  up: '#7fb069',
  down: '#d9534f',
  paper: '#efe6cf',
  shutter: '#5a4632',
  skin: '#e8b48c',
  local: '#3f6d78',
  stroller: '#a87347',
  tourist: '#6e4a6e',
  teal: '#2fa8a0',
  plum: '#9a5fb0',
  amber: '#f2a65a',
};

export function beginButtons(state) {
  state.buttons = [];
}

export function addButton(state, x, y, w, h, action, arg) {
  state.buttons.push({ x, y, w, h, action, arg });
}

function mouseIn(state, x, y, w, h) {
  const m = state.mouse;
  return m && m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
}

export function drawPlaque(ctx, x, y, w, h, style) {
  const edge = style === 'brass' ? PAL.brassDark : PAL.ink;
  ctx.fillStyle = edge;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  // Layered fill: a lit top band over a shaded base, so every plaque
  // reads as a physical object catching the pier's light.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (style === 'brass') {
    g.addColorStop(0, PAL.brassLight);
    g.addColorStop(0.45, PAL.brass);
    g.addColorStop(1, '#c08f2e');
  } else if (style === 'dark') {
    g.addColorStop(0, '#33241a');
    g.addColorStop(1, PAL.inkSoft);
  } else {
    g.addColorStop(0, PAL.boardLight);
    g.addColorStop(0.5, PAL.board);
    g.addColorStop(1, '#7c4f2c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,246,216,0.35)';
  ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = 'rgba(27,23,20,0.28)';
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x + 2, y + 2, 2, 2);
  ctx.fillRect(x + w - 4, y + 2, 2, 2);
  ctx.fillRect(x + 2, y + h - 4, 2, 2);
  ctx.fillRect(x + w - 4, y + h - 4, 2, 2);
}

export function drawButton(ctx, state, x, y, w, h, label, action, arg, opts = {}) {
  const hot = mouseIn(state, x, y, w, h);
  const dim = opts.dim;
  drawPlaque(ctx, x, y, w, h, opts.brass ? 'brass' : 'wood');
  if (hot && !dim) {
    ctx.fillStyle = 'rgba(255,244,200,0.25)';
    ctx.fillRect(x, y, w, h);
  }
  if (dim) {
    ctx.fillStyle = 'rgba(20,14,8,0.45)';
    ctx.fillRect(x, y, w, h);
  }
  const scale = opts.scale || 1;
  const ty = y + Math.round((h - 7 * scale) / 2);
  drawTextCentered(ctx, label, x + w / 2, ty, scale, dim ? PAL.ropeDim : PAL.ink);
  addButton(state, x, y, w, h, action, arg);
}

export function drawGoodIcon(ctx, good, x, y, s) {
  if (good === 'lamp') {
    ctx.fillStyle = PAL.brassDark;
    ctx.fillRect(x + 2 * s, y, 3 * s, 2 * s);
    ctx.fillStyle = PAL.lampGlow;
    ctx.beginPath();
    ctx.arc(x + 3.5 * s, y + 4.5 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(x + 3 * s, y + 3 * s, 1 * s, 2 * s);
  } else if (good === 'noodle') {
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(x + 2 * s, y, 1 * s, 2 * s);
    ctx.fillRect(x + 4 * s, y, 1 * s, 2 * s);
    ctx.fillStyle = PAL.noodleRed;
    ctx.fillRect(x, y + 3 * s, 7 * s, 2 * s);
    ctx.fillRect(x + 1 * s, y + 5 * s, 5 * s, 1 * s);
    ctx.fillStyle = PAL.noodleDark;
    ctx.fillRect(x + 2 * s, y + 6 * s, 3 * s, 1 * s);
  } else {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(x + 3.5 * s, y + 3.5 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.arc(x + 3.5 * s, y + 3.5 * s, 1.4 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawArrow(ctx, x, y, dir, s) {
  ctx.fillStyle = dir === 'up' ? PAL.up : dir === 'down' ? PAL.down : PAL.ropeDim;
  if (dir === 'up') {
    ctx.beginPath();
    ctx.moveTo(x + 3 * s, y);
    ctx.lineTo(x + 6 * s, y + 5 * s);
    ctx.lineTo(x, y + 5 * s);
    ctx.closePath();
    ctx.fill();
  } else if (dir === 'down') {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6 * s, y);
    ctx.lineTo(x + 3 * s, y + 5 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x, y + 2 * s, 6 * s, 2 * s);
  }
}

export function drawDemandChip(ctx, x, y, good, weather) {
  const dir = demandArrow(weather, good);
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(x, y, 21, 11);
  ctx.fillStyle = dir === 'up' ? 'rgba(127,176,105,0.35)' : dir === 'down' ? 'rgba(217,83,79,0.35)' : 'rgba(201,177,131,0.2)';
  ctx.fillRect(x, y, 21, 11);
  drawGoodIcon(ctx, good, x + 2, y + 2, 1);
  drawArrow(ctx, x + 12, y + 3, dir, 1);
}

// The canvas top strip: money (coins land here), day with its phase,
// today's weather with demand chips, and tomorrow at a glance.
export function drawHud(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 30);
  g.addColorStop(0, '#2c2016');
  g.addColorStop(1, PAL.inkSoft);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 384, 30);
  ctx.fillStyle = PAL.brass;
  ctx.fillRect(0, 29, 384, 1);
  drawPlaque(ctx, 4, 3, 100, 23, 'brass');
  if (state.plaquePulse > 0) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 2.5, 102, 25);
  }
  ctx.fillStyle = PAL.brassDark;
  ctx.beginPath();
  ctx.arc(15, 14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.brassLight;
  ctx.beginPath();
  ctx.arc(15, 14, 3.4, 0, Math.PI * 2);
  ctx.fill();
  drawText(ctx, '$', 12.5, 10.5, 1, PAL.brassDark);
  const moneyText = '$' + state.money;
  if (textWidth(moneyText, 3) <= 78) {
    drawText(ctx, moneyText, 24, 4, 3, PAL.ink);
  } else {
    drawText(ctx, 'MONEY', 24, 5, 1, PAL.ink);
    drawText(ctx, moneyText, 24, 12, 2, PAL.ink);
  }
  drawPlaque(ctx, 108, 3, 72, 23, 'wood');
  drawText(ctx, 'DAY', 114, 5, 1, PAL.rope);
  drawText(ctx, state.day + '/' + LAST_DAY, 114, 12, 2, PAL.paper);
  const weather = weatherOnDay(state, state.day);
  drawPlaque(ctx, 184, 3, 128, 23, 'wood');
  drawText(ctx, weather, 190, 4, 2, PAL.paper);
  drawText(ctx, 'TMR ' + tomorrowWeather(state), 190, 19, 1, PAL.rope);
  drawDemandChip(ctx, 242, 5, 'lamp', weather);
  drawDemandChip(ctx, 265, 5, 'noodle', weather);
  drawDemandChip(ctx, 288, 5, 'coil', weather);
  drawText(ctx, 'DEMAND', 242, 18, 1, PAL.ropeDim);
  drawButton(ctx, state, 316, 4, 20, 21, state.paused ? '>' : '', 'pause', null, { brass: true });
  if (!state.paused) {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(322, 10, 3, 9);
    ctx.fillRect(327, 10, 3, 9);
  }
  drawButton(ctx, state, 338, 4, 20, 21, state.speed + 'X', 'speed', null, { brass: true });
  drawButton(ctx, state, 360, 4, 20, 21, 'SND', 'mute', null, { brass: true, dim: state.muted });
}

export function drawPriceTag(ctx, berth, selected) {
  const stall = berth.stall;
  if (!stall) return;
  const r = priceTagRect(berth.index);
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2, r.y - 9);
  ctx.lineTo(r.x + r.w / 2, r.y);
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
  ctx.fillStyle = PAL.rope;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  if (selected) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
  }
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(r.x + 2, r.y + 2, 2, 2);
  ctx.fillRect(r.x + r.w - 4, r.y + 2, 2, 2);
  const tagText = '$' + stall.price;
  const tagScale = textWidth(tagText, 3) <= r.w - 4 ? 3 : 2;
  drawTextCentered(ctx, tagText, r.x + r.w / 2, r.y + Math.round((r.h - 7 * tagScale) / 2), tagScale, PAL.ink);
}

export function drawStockPips(ctx, x, y, stall) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  for (let i = 0; i < cap; i += 1) {
    const px = x + (i % 12) * 5;
    const py = y + Math.floor(i / 12) * 6;
    ctx.fillStyle = i < have ? stallType(stall.typeId).accent : 'rgba(239,230,207,0.25)';
    ctx.fillRect(px, py, 3, 4);
  }
}

function drawUpgradePlaque(ctx, state, x, y, w, upgradeId, berthIndex, label) {
  const up = UPGRADES[upgradeId];
  const owned = hasUpgrade(state, upgradeId, berthIndex);
  const afford = state.money >= up.cost;
  drawButton(ctx, state, x, y, w, 13, label, 'upgrade', upgradeId, {
    brass: owned,
    dim: !owned && !afford,
  });
}

function ledgerRow(ctx, x, y, label, amount, color) {
  drawText(ctx, label, x, y, 2, PAL.paper);
  const text = (amount < 0 ? '-' : '+') + Math.abs(amount);
  drawText(ctx, text, x + 260 - textWidth(text, 2), y, 2, color);
}

// Profit history as standing bars around a zero line: green days rise,
// red days sink. Drawn on the canvas ledger and mirrored in HTML.
export function drawProfitBars(ctx, state, x, y, w, h) {
  const { rows, scale } = profitHistory(state, 10);
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(x, y, w, h);
  const zeroY = y + Math.round(h * 0.55);
  ctx.fillStyle = PAL.ropeDim;
  ctx.fillRect(x + 4, zeroY, w - 8, 1);
  drawText(ctx, 'PROFIT HISTORY', x + 6, y + 3, 1, PAL.rope);
  if (rows.length === 0) {
    drawText(ctx, 'NO CLOSED DAYS YET', x + 6, zeroY - 10, 1, PAL.ropeDim);
    return;
  }
  const slot = Math.floor((w - 12) / 10);
  const barW = Math.max(4, slot - 3);
  rows.forEach((record, i) => {
    const bx = x + 6 + i * slot;
    const frac = Math.min(1, Math.abs(record.net) / scale);
    const barH = Math.max(2, Math.round(frac * (h * 0.38)));
    ctx.fillStyle = record.net < 0 ? PAL.down : PAL.up;
    if (record.net < 0) ctx.fillRect(bx, zeroY + 1, barW, barH);
    else ctx.fillRect(bx, zeroY - barH, barW, barH);
    drawText(ctx, String(record.day), bx, y + h - 9, 1, PAL.ropeDim);
  });
  const last = rows[rows.length - 1];
  const tag = (last.net < 0 ? '-' : '+') + Math.abs(last.net);
  drawText(ctx, tag, x + w - 6 - textWidth(tag, 1), y + 3, 1, last.net < 0 ? PAL.down : PAL.up);
}

export function drawLedger(ctx, state) {
  const rec = state.lastLedger;
  if (!rec) return;
  const x = 40;
  const y = 10;
  const w = 304;
  const h = 222;
  const buttonY = y + 196;
  drawPlaque(ctx, x, y, w, h, 'wood');
  drawText(ctx, 'DAY ' + rec.day, x + 16, y + 9, 3, PAL.paper);
  const netText = (rec.net < 0 ? '-' : '+') + Math.abs(rec.net);
  drawText(ctx, netText, x + w - 16 - textWidth(netText, 4), y + 5, 4, rec.net < 0 ? PAL.down : PAL.up);
  ctx.fillStyle = PAL.ropeDim;
  ctx.fillRect(x + 16, y + 34, w - 32, 1);
  let ry = y + 40;
  ledgerRow(ctx, x + 16, ry, 'SALES', rec.sales, PAL.up);
  ry += 14;
  ledgerRow(ctx, x + 16, ry, 'STOCK', -rec.stockBought, PAL.paper);
  ry += 14;
  ledgerRow(ctx, x + 16, ry, 'SPOILAGE', -rec.spoilage, rec.spoilage > 0 ? PAL.down : PAL.paper);
  if (rec.spoiledBowls > 0) {
    drawText(ctx, rec.spoiledBowls + ' BOWLS SPOILED', x + 118, ry + 4, 1, PAL.down);
  }
  ry += 14;
  ledgerRow(ctx, x + 16, ry, 'WAGES', -rec.wages, PAL.paper);
  ry += 14;
  if (rec.leases > 0) {
    ledgerRow(ctx, x + 16, ry, 'LEASES', -rec.leases, PAL.paper);
    ry += 14;
  }
  if (rec.upgrades > 0) {
    ledgerRow(ctx, x + 16, ry, 'UPGRADES', -rec.upgrades, PAL.paper);
    ry += 14;
  }
  drawText(ctx, 'SOLD ' + rec.sold + '  REFUSED ' + rec.refused + '  WALKED ' + rec.walkedOff, x + 16, ry + 1, 1, PAL.rope);
  ry += 10;
  const seg = rec.bySegment || {};
  const segText =
    'LOCALS ' + (seg.local ? seg.local.sold : 0) + '/' + (seg.local ? seg.local.refused : 0) +
    '  STROLL ' + (seg.stroller ? seg.stroller.sold : 0) + '/' + (seg.stroller ? seg.stroller.refused : 0) +
    '  TOUR ' + (seg.tourist ? seg.tourist.sold : 0) + '/' + (seg.tourist ? seg.tourist.refused : 0);
  drawText(ctx, 'BOUGHT/REFUSED: ' + segText, x + 16, ry, 1, PAL.ropeDim);
  ry += 10;
  drawText(ctx, lossExplanation(rec), x + 16, ry, 1, rec.net < 0 ? PAL.down : PAL.rope);
  ry += 11;
  // The bars shrink on lease/upgrade days so nothing ever slides under
  // the buttons; the spoilage sentence rides in the HTML panel instead.
  const barsH = Math.max(20, Math.min(29, buttonY - 42 - ry));
  drawProfitBars(ctx, state, x + 16, ry, w - 32, barsH);
  ry += barsH + 5;
  drawText(ctx, 'MONEY $' + state.money, x + 16, ry, 2, PAL.brassLight);
  const barX = x + 150;
  const barW = 74;
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(barX, ry + 2, barW, 9);
  ctx.fillStyle = PAL.brass;
  ctx.fillRect(barX, ry + 2, Math.max(0, Math.min(barW, (state.money / GOAL_MONEY) * barW)), 9);
  drawText(ctx, 'GOAL $' + GOAL_MONEY, barX + barW + 6, ry + 3, 1, PAL.rope);
  ry += 15;
  const tmr = tomorrowWeather(state);
  if (ry + 16 < buttonY) {
    drawText(ctx, 'TOMORROW: ' + tmr + ' - STOCK ' + hottestGood(tmr).toUpperCase() + 'S', x + 16, ry, 1, PAL.rope);
    drawText(ctx, paceLine(state), x + 16, ry + 9, 1, PAL.ropeDim);
  }
  // Night work: rig the gangway, then open tomorrow. The painted sign
  // lives in the HTML upgrades panel; the canvas keeps the rope plaque
  // the ledger story points at.
  drawUpgradePlaque(ctx, state, x + 14, buttonY, 150, 'gangway', -1, hasUpgrade(state, 'gangway', -1) ? 'ROPE UPGRADE OK' : 'ROPE UPGRADE - 40');
  drawButton(ctx, state, x + 176, buttonY - 2, 112, 24, 'NEXT DAY', 'nextDay', null, { brass: true, scale: 2 });
}
