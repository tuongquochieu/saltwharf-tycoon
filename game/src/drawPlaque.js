// drawPlaque.js — every rectangle on Saltwharf is a physical object: brass
// money plaques, painted price tags, a notice board for running a stall,
// and the big night ledger. This file draws them and registers their clicks.

import { drawText, drawTextCentered, textWidth } from './bitmapFont.js';
import { stallType, STALL_ORDER, CRATE_SIZE } from './stallCatalog.js';
import { GOAL_MONEY, LAST_DAY, stockOf, shelfCapOf } from './pierSlots.js';
import { priceTagRect, crateCost } from './priceTags.js';
import { maxClerks } from './clerkShift.js';
import { UPGRADES, UPGRADE_ORDER, hasUpgrade } from './upgrades.js';
import { demandArrow, tomorrowWeather, weatherOnDay } from './weatherDemand.js';

export const PAL = {
  ink: '#1b1714',
  inkSoft: '#241a12',
  board: '#8d5b3a',
  boardDark: '#6e452a',
  boardLight: '#a87347',
  rope: '#e4d4b0',
  ropeDim: '#c9b183',
  brass: '#d7a441',
  brassLight: '#f0c14a',
  brassDark: '#9a742a',
  waterDeep: '#14324a',
  waterLight: '#2f6d78',
  fog: '#d5dde2',
  noodleRed: '#c44736',
  noodleDark: '#8f2f22',
  lampGlow: '#f6d67c',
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
  const fill = style === 'brass' ? PAL.brass : style === 'dark' ? PAL.inkSoft : PAL.board;
  const edge = style === 'brass' ? PAL.brassDark : PAL.ink;
  ctx.fillStyle = edge;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = style === 'brass' ? PAL.brassLight : PAL.boardLight;
  ctx.fillRect(x, y, w, 1);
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
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(x, y, 21, 11);
  drawGoodIcon(ctx, good, x + 2, y + 2, 1);
  drawArrow(ctx, x + 12, y + 3, demandArrow(weather, good), 1);
}

export function drawHud(ctx, state) {
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(0, 0, 384, 30);
  ctx.fillStyle = PAL.brassDark;
  ctx.fillRect(0, 29, 384, 1);
  // Money plaque (coins arc here).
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
  drawText(ctx, 'MONEY', 24, 5, 1, PAL.ink);
  drawText(ctx, '$' + state.money, 24, 12, 2, PAL.ink);
  // Day plaque.
  drawPlaque(ctx, 108, 3, 72, 23, 'wood');
  drawText(ctx, 'DAY', 114, 5, 1, PAL.rope);
  drawText(ctx, state.day + '/' + LAST_DAY, 114, 12, 2, PAL.paper);
  // Weather + forecast plaque.
  const weather = weatherOnDay(state, state.day);
  drawPlaque(ctx, 184, 3, 128, 23, 'wood');
  drawText(ctx, weather + ' TODAY', 190, 5, 1, PAL.paper);
  drawText(ctx, 'TMR ' + tomorrowWeather(state), 190, 16, 1, PAL.rope);
  drawDemandChip(ctx, 242, 5, 'lamp', weather);
  drawDemandChip(ctx, 265, 5, 'noodle', weather);
  drawDemandChip(ctx, 288, 5, 'coil', weather);
  drawText(ctx, 'DEMAND', 242, 18, 1, PAL.ropeDim);
  // Pause / speed / sound buttons.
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
  drawTextCentered(ctx, '$' + stall.price, r.x + r.w / 2, r.y + 1, 2, PAL.ink);
}

function drawStockPips(ctx, x, y, stall) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  for (let i = 0; i < cap; i++) {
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

const TINY_UPGRADE_LABELS = { gangway: 'ROPE', shelf: 'SHELF', clerk2: 'CLERK2', sign: 'SIGN' };

function upgradeLabel(state, upgradeId, berthIndex, style) {
  const up = UPGRADES[upgradeId];
  const owned = hasUpgrade(state, upgradeId, berthIndex);
  if (style === 'tiny') return owned ? TINY_UPGRADE_LABELS[upgradeId] + ' OK' : TINY_UPGRADE_LABELS[upgradeId] + ' ' + up.cost;
  return owned ? up.short + ' OK' : up.short + ' - ' + up.cost;
}

export function drawBerthBoard(ctx, state) {
  const idx = state.selectedBerth;
  if (idx < 0) return;
  const berth = state.berths[idx];
  const x = 62;
  const y = 168;
  const w = 260;
  const h = 68;
  drawPlaque(ctx, x, y, w, h, 'wood');
  ctx.fillStyle = PAL.boardDark;
  ctx.fillRect(x + 4, y + 16, w - 8, 1);
  drawButton(ctx, state, x + w - 20, y + 3, 16, 12, 'X', 'closeBoard', null, { brass: true });
  if (!berth.stall) {
    drawText(ctx, 'BERTH ' + (idx + 1) + ' - LEASE A STALL', x + 8, y + 4, 1, PAL.paper);
    STALL_ORDER.forEach((typeId, i) => {
      const t = stallType(typeId);
      const bx = x + 8 + i * 84;
      const by = y + 20;
      const afford = state.money >= t.leaseCost;
      drawButton(ctx, state, bx, by, 78, 36, '', 'build', typeId, { dim: !afford });
      drawGoodIcon(ctx, t.good, bx + 34, by + 3, 1);
      drawTextCentered(ctx, t.name, bx + 39, by + 12, 1, afford ? PAL.ink : PAL.ropeDim);
      drawTextCentered(ctx, '$' + t.leaseCost, bx + 39, by + 21, 2, afford ? PAL.ink : PAL.ropeDim);
    });
    drawTextCentered(ctx, 'EACH STALL SELLS ONE GOOD', x + w / 2, y + 58, 1, PAL.rope);
    return;
  }
  const stall = berth.stall;
  const t = stallType(stall.typeId);
  drawText(ctx, t.name, x + 8, y + 4, 1, PAL.paper);
  drawText(ctx, 'SOLD ' + stall.soldToday, x + 120, y + 4, 1, PAL.rope);
  // Price row.
  drawText(ctx, 'PRICE', x + 8, y + 22, 1, PAL.rope);
  drawButton(ctx, state, x + 44, y + 19, 14, 13, '-', 'priceDown', null, { brass: true, scale: 2 });
  drawTextCentered(ctx, '$' + stall.price, x + 72, y + 19, 2, PAL.paper);
  drawButton(ctx, state, x + 88, y + 19, 14, 13, '+', 'priceUp', null, { brass: true, scale: 2 });
  // Stock row.
  drawText(ctx, 'STOCK', x + 112, y + 22, 1, PAL.rope);
  drawStockPips(ctx, x + 148, y + 21, stall);
  const room = shelfCapOf(stall) - stockOf(stall);
  drawButton(ctx, state, x + 212, y + 19, 42, 13, 'BUY $' + crateCost(stall.typeId), 'buyStock', null, {
    brass: true,
    dim: room <= 0 || state.money < crateCost(stall.typeId),
  });
  // Clerk row.
  drawText(ctx, 'CLERK', x + 8, y + 37, 1, PAL.rope);
  for (let i = 0; i < maxClerks(stall); i++) {
    ctx.fillStyle = i < stall.clerks ? PAL.brassLight : 'rgba(239,230,207,0.25)';
    ctx.beginPath();
    ctx.arc(x + 48 + i * 10, y + 40, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawButton(ctx, state, x + 72, y + 34, 34, 13, 'HIRE', 'hire', null, {
    brass: true,
    dim: stall.clerks >= maxClerks(stall),
  });
  drawButton(ctx, state, x + 110, y + 34, 34, 13, 'FIRE', 'fire', null, {
    brass: true,
    dim: stall.clerks <= 0,
  });
  drawText(ctx, stall.clerks === 0 ? 'SHUTTER DOWN!' : 'WAGE $6/DAY', x + 152, y + 37, 1, stall.clerks === 0 ? PAL.down : PAL.rope);
  // Upgrades row.
  drawText(ctx, 'FIT:', x + 8, y + 53, 1, PAL.rope);
  UPGRADE_ORDER.forEach((upgradeId, i) => {
    drawUpgradePlaque(ctx, state, x + 36 + i * 55, y + 50, 54, upgradeId, idx, upgradeLabel(state, upgradeId, idx, 'tiny'));
  });
}

function ledgerRow(ctx, x, y, label, amount, color) {
  drawText(ctx, label, x, y, 2, PAL.paper);
  const text = (amount < 0 ? '-' : '+') + Math.abs(amount);
  drawText(ctx, text, x + 260 - textWidth(text, 2), y, 2, color);
}

export function drawLedger(ctx, state) {
  const rec = state.lastLedger;
  if (!rec) return;
  const x = 46;
  const y = 14;
  const w = 292;
  const h = 216;
  drawPlaque(ctx, x, y, w, h, 'wood');
  drawText(ctx, 'DAY ' + rec.day, x + 16, y + 12, 3, PAL.paper);
  const netText = (rec.net < 0 ? '-' : '+') + Math.abs(rec.net);
  drawText(ctx, netText, x + w - 16 - textWidth(netText, 4), y + 8, 4, rec.net < 0 ? PAL.down : PAL.up);
  ctx.fillStyle = PAL.ropeDim;
  ctx.fillRect(x + 16, y + 40, w - 32, 1);
  let ry = y + 48;
  ledgerRow(ctx, x + 16, ry, 'SALES', rec.sales, PAL.up);
  ry += 16;
  ledgerRow(ctx, x + 16, ry, 'STOCK', -rec.stockBought, PAL.paper);
  ry += 16;
  ledgerRow(ctx, x + 16, ry, 'SPOILAGE', -rec.spoilage, rec.spoilage > 0 ? PAL.down : PAL.paper);
  if (rec.spoiledBowls > 0) {
    drawText(ctx, rec.spoiledBowls + ' BOWLS SPOILED', x + 118, ry + 4, 1, PAL.down);
  }
  ry += 16;
  ledgerRow(ctx, x + 16, ry, 'WAGES', -rec.wages, PAL.paper);
  ry += 16;
  if (rec.leases > 0) {
    ledgerRow(ctx, x + 16, ry, 'LEASES', -rec.leases, PAL.paper);
    ry += 16;
  }
  if (rec.upgrades > 0) {
    ledgerRow(ctx, x + 16, ry, 'UPGRADES', -rec.upgrades, PAL.paper);
    ry += 16;
  }
  drawText(ctx, 'SOLD ' + rec.sold + '  REFUSED ' + rec.refused + '  WALKED ' + rec.walkedOff, x + 16, ry + 2, 1, PAL.rope);
  ry += 16;
  drawText(ctx, 'MONEY $' + state.money, x + 16, ry, 2, PAL.brassLight);
  const barX = x + 140;
  const barW = 84;
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillRect(barX, ry + 2, barW, 9);
  ctx.fillStyle = PAL.brass;
  ctx.fillRect(barX, ry + 2, Math.max(0, Math.min(barW, (state.money / GOAL_MONEY) * barW)), 9);
  drawText(ctx, 'GOAL $' + GOAL_MONEY, barX + barW + 6, ry + 3, 1, PAL.rope);
  ry += 18;
  const tmr = tomorrowWeather(state);
  const hotGood = ['lamp', 'noodle', 'coil'].find((g) => demandArrow(tmr, g) === 'up');
  const advice = hotGood ? ' - STOCK ' + hotGood.toUpperCase() + 'S' : '';
  drawText(ctx, 'TOMORROW: ' + tmr + advice, x + 16, ry, 1, PAL.rope);
  if (ry + 24 < y + 186) {
    const fittings = state.berths
      .filter((b) => b.stall)
      .map((b) => {
        const bits = [];
        if (b.stall.shelfUpgraded) bits.push('SHELF');
        if (b.stall.secondClerk) bits.push('2ND CLERK');
        return stallType(b.stall.typeId).goodName + ': ' + (bits.length ? bits.join('+') : '-');
      })
      .join('  ');
    drawText(ctx, 'FITTINGS: ' + fittings, x + 16, ry + 11, 1, PAL.ropeDim);
    const daysLeft = LAST_DAY - rec.day;
    const need = GOAL_MONEY - state.money;
    const pace = daysLeft > 0 ? Math.ceil(need / daysLeft) : need;
    drawText(ctx, 'PACE: NEED $' + need + ' IN ' + daysLeft + ' DAYS ($' + pace + '/DAY)', x + 16, ry + 22, 1, PAL.ropeDim);
  }
  // Night work: rig the gangway, paint the sign, then open tomorrow.
  drawUpgradePlaque(ctx, state, x + 14, y + 188, 150, 'gangway', -1, upgradeLabel(state, 'gangway', -1, 'full'));
  drawUpgradePlaque(ctx, state, x + 14, y + 203, 150, 'sign', -1, upgradeLabel(state, 'sign', -1, 'full'));
  drawButton(ctx, state, x + 172, y + 190, 106, 24, 'NEXT DAY', 'nextDay', null, { brass: true, scale: 2 });
}

export { CRATE_SIZE };
