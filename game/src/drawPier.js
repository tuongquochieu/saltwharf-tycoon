// The pier at a glance.
// Sky holding the weather word, three berths with unmistakable
// silhouettes (lamp kiosk, noodle barge, net loft), the crowd walking
// the boards in segment colours - teal locals, rust strollers, plum
// tourists - coins arcing home, and the water working underneath.

import { drawText, drawTextCentered, textWidth } from './bitmapFont.js';
import { PAL, drawPlaque, drawButton, drawGoodIcon, drawArrow, drawPriceTag } from './drawPlaque.js';
import { DECK_Y, stockOf, shelfCapOf } from './pierSlots.js';
import { stallType, STALL_ORDER } from './stallCatalog.js';
import { demandArrow, weatherOnDay } from './weatherDemand.js';
import { isOpen } from './clerkShift.js';
import { coinPos } from './coinFlight.js';
import { dayProgress, sunHeight, isDusk } from './dayClock.js';
import { LABEL_TICKS, segmentById } from './customerWalk.js';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w || 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function skyColorFor(state, mode) {
  if (mode === 'night') return PAL.skyNight;
  if (mode === 'title') return PAL.skyDawn;
  const weather = weatherOnDay(state, state.day);
  if (weather === 'FOG') return PAL.skyFog;
  if (weather === 'RAIN') return PAL.skyRain;
  if (weather === 'GALE') return PAL.skyGale;
  const p = dayProgress(state);
  if (p < 0.1) return PAL.skyDawn;
  if (p > 0.86) return PAL.skyDusk;
  return PAL.skyDay;
}

function drawSky(ctx, state, mode) {
  const top = mode === 'play' ? 30 : 0;
  rect(ctx, 0, top, 384, 104 - top, skyColorFor(state, mode));
  if (mode === 'title') {
    rect(ctx, 0, 58, 384, 46, '#f2c48d');
    disc(ctx, 340, 88, 13, PAL.lampGlow);
    disc(ctx, 340, 88, 9, PAL.brassLight);
    for (let i = 0; i < 3; i += 1) {
      const gx = 40 + i * 46 + Math.sin(state.tick * 0.01 + i) * 3;
      const gy = 34 + i * 9;
      line(ctx, gx - 5, gy, gx, gy - 3, PAL.inkSoft, 1.4);
      line(ctx, gx, gy - 3, gx + 5, gy, PAL.inkSoft, 1.4);
    }
    return;
  }
  if (mode === 'night') {
    disc(ctx, 330, 40, 11, PAL.paper);
    disc(ctx, 326, 37, 9, PAL.skyNight);
    for (let i = 0; i < 26; i += 1) {
      const sx = (i * 67 + 13) % 384;
      const sy = 8 + ((i * 31) % 70);
      rect(ctx, sx, sy, 1.6, 1.6, PAL.paper);
    }
    return;
  }
  if (weatherOnDay(state, state.day) === 'CLEAR') {
    const sx = 252 + dayProgress(state) * 104;
    const sy = 66 - sunHeight(state) * 18;
    disc(ctx, sx, sy, 12, PAL.lampGlow);
    disc(ctx, sx, sy, 8, PAL.brassLight);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + state.tick * 0.004;
      line(ctx, sx + Math.cos(a) * 14, sy + Math.sin(a) * 14, sx + Math.cos(a) * 19, sy + Math.sin(a) * 19, PAL.brassLight, 2);
    }
  }
}

function drawWeatherGlyph(ctx, weather, x, y, color) {
  if (weather === 'FOG') {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 34, 4);
    ctx.fillRect(x + 6, y + 8, 28, 4);
    ctx.fillRect(x, y + 16, 34, 4);
  } else if (weather === 'RAIN') {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x + i * 8, y + (i % 2) * 5, 2.4, 11);
  } else if (weather === 'GALE') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + i * 8);
      ctx.quadraticCurveTo(x + 18, y + i * 8 - 5, x + 34, y + i * 8);
      ctx.stroke();
    }
  } else {
    disc(ctx, x + 16, y + 11, 9, PAL.lampGlow);
    disc(ctx, x + 16, y + 11, 6, PAL.brassLight);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, x + 16 + Math.cos(a) * 11, y + 11 + Math.sin(a) * 11, x + 16 + Math.cos(a) * 15, y + 11 + Math.sin(a) * 15, PAL.brassLight, 2);
    }
  }
}

function drawWeatherWord(ctx, state) {
  const weather = weatherOnDay(state, state.day);
  const sway = weather === 'GALE' ? Math.sin(state.tick * 0.12) * 2 : 0;
  const color = weather === 'FOG' ? '#f4f8fa' : weather === 'RAIN' ? '#dcebf2' : weather === 'GALE' ? '#e8e2d4' : '#fff3c4';
  drawText(ctx, weather, 14 + sway + 3, 36, 5, PAL.inkSoft);
  drawText(ctx, weather, 14 + sway, 33, 5, color);
  drawWeatherGlyph(ctx, weather, 22 + textWidth(weather, 5), 40, color);
}

function drawWeatherEffects(ctx, state) {
  const weather = weatherOnDay(state, state.day);
  const t = state.tick;
  if (weather === 'FOG') {
    ctx.fillStyle = 'rgba(213,221,226,0.4)';
    const off = (t * 0.25) % 60;
    ctx.fillRect(-60 + off, 58, 220, 16);
    ctx.fillRect(180 - off, 92, 260, 18);
    ctx.fillStyle = 'rgba(213,221,226,0.3)';
    ctx.fillRect(-40 + off * 1.4, 122, 300, 20);
    ctx.fillRect(120 - off, 140, 280, 12);
  } else if (weather === 'RAIN') {
    ctx.fillStyle = 'rgba(207,227,238,0.75)';
    for (let i = 0; i < 46; i += 1) {
      const x = (i * 53 + t * 3) % 388;
      const y = 30 + ((i * 37 + t * 9) % 122);
      ctx.fillRect(x, y, 1.4, 6);
    }
  } else if (weather === 'GALE') {
    ctx.fillStyle = 'rgba(232,226,212,0.5)';
    for (let i = 0; i < 22; i += 1) {
      const x = (((i * 61 - t * 6) % 420) + 420) % 420 - 20;
      const y = 36 + ((i * 29) % 104);
      ctx.fillRect(x, y, 15, 1.6);
    }
  }
}

function drawDistantSea(ctx, state, mode) {
  rect(ctx, 0, 104, 384, 44, mode === 'night' ? '#1d3a52' : PAL.waterLight);
  poly(ctx, [[0, 104], [52, 92], [96, 104]], mode === 'night' ? '#122636' : '#4a7d8a');
  ctx.fillStyle = mode === 'night' ? 'rgba(239,230,207,0.25)' : 'rgba(239,230,207,0.4)';
  for (let i = 0; i < 14; i += 1) {
    const x = (i * 71 + ((state.tick >> 3) * 3)) % 384;
    const y = 112 + (i % 4) * 8;
    ctx.fillRect(x, y, 8, 1.6);
  }
}

function drawDeckAndWater(ctx, state, mode) {
  rect(ctx, 0, 166, 384, 74, mode === 'night' ? '#0e2438' : PAL.waterDeep);
  const chop = mode === 'play' && weatherOnDay(state, state.day) === 'GALE' ? 2.4 : 1;
  ctx.fillStyle = PAL.waterLight;
  for (let row = 0; row < 4; row += 1) {
    const y = 178 + row * 15;
    for (let i = 0; i < 9; i += 1) {
      const x = (i * 47 + row * 31 + ((state.tick >> 3) * 5)) % 384;
      ctx.fillRect(x, y, 7 * chop, 2);
    }
  }
  for (let i = 0; i < 11; i += 1) {
    const x = 10 + i * 36;
    rect(ctx, x, 164, 7, 76, PAL.inkSoft);
    rect(ctx, x, 164, 2, 76, PAL.boardDark);
    if (i % 2 === 0 && i < 10) line(ctx, x + 7, 196, x + 36, 224, PAL.inkSoft, 3);
  }
  rect(ctx, 0, 148, 384, 18, PAL.board);
  rect(ctx, 0, 148, 384, 2, PAL.boardLight);
  rect(ctx, 0, 160, 384, 6, PAL.boardDark);
  ctx.fillStyle = PAL.boardDark;
  for (let x = 8; x < 384; x += 16) ctx.fillRect(x, 150, 1, 16);
  for (const px of [12, 130, 252]) {
    rect(ctx, px, 116, 4, 36, PAL.boardDark);
    disc(ctx, px + 2, 114, 3, PAL.brassDark);
  }
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1.6;
  for (const [x1, x2] of [[16, 130], [134, 252], [256, 370]]) {
    ctx.beginPath();
    ctx.moveTo(x1, 120);
    ctx.quadraticCurveTo((x1 + x2) / 2, 132, x2, 120);
    ctx.stroke();
    // Lanterns strung along the rope: the pier's evening jewellery,
    // lit whenever the lamps are.
    for (let i = 1; i < 8; i += 1) {
      const t = i / 8;
      const lx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const ly = (1 - t) * (1 - t) * 120 + 2 * (1 - t) * t * 132 + t * t * 120;
      line(ctx, lx, ly, lx, ly + 3, PAL.inkSoft, 1);
      disc(ctx, lx, ly + 5.5, 3.4, 'rgba(246,214,124,0.35)');
      disc(ctx, lx, ly + 5.5, 2.1, i % 2 ? PAL.lampGlow : PAL.brassLight);
    }
  }
  // Crates and barrels waiting on the boards between the berths.
  for (const gx of [122, 246]) {
    rect(ctx, gx, 140, 13, 12, PAL.boardLight);
    rect(ctx, gx, 140, 13, 2, PAL.boardDark);
    line(ctx, gx, 140, gx + 13, 152, PAL.boardDark, 1.2);
    rect(ctx, gx + 3, 130, 10, 10, PAL.board);
    rect(ctx, gx + 3, 130, 10, 2, PAL.boardDark);
    disc(ctx, gx + 20, 145, 5.5, PAL.boardDark);
    rect(ctx, gx + 14.5, 142.5, 11, 1.8, PAL.brassDark);
    rect(ctx, gx + 14.5, 147.5, 11, 1.8, PAL.brassDark);
  }
  if (state.gangway) {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(2, 144);
    ctx.lineTo(382, 144);
    ctx.stroke();
  }
  if (state.paintedSign) {
    // The painted sign is the pier's billboard: name big enough to
    // read across the harbour, trades listed underneath, lanterns
    // at both ends.
    drawPlaque(ctx, 114, 151, 156, 25, 'wood');
    drawTextCentered(ctx, 'SALTWHARF', 192, 154, 2, PAL.brassLight);
    drawTextCentered(ctx, 'LAMPS - NOODLES - COILS', 192, 168, 1, PAL.rope);
    for (const lx of [121, 263]) {
      disc(ctx, lx, 163, 5, 'rgba(246,214,124,0.4)');
      disc(ctx, lx, 163, 3, PAL.lampGlow);
      rect(ctx, lx - 1, 159, 2, 2, '#fff6d8');
    }
  }
  drawBoat(ctx, state, mode);
}

function drawBoat(ctx, state, mode) {
  const bob = Math.sin(state.tick * 0.06) * 1.4;
  const y = 206 + bob;
  line(ctx, 62, y - 24, 62, y + 6, PAL.boardDark, 3);
  poly(ctx, [[64, y - 22], [64, y + 2], [80, y + 2]], mode === 'night' ? '#8a7a5c' : PAL.rope);
  poly(ctx, [[24, y + 4], [106, y + 4], [94, y + 17], [38, y + 17]], PAL.boardDark);
  rect(ctx, 24, y + 4, 82, 3, PAL.boardLight);
  rect(ctx, 40, y - 4, 12, 8, PAL.board);
  rect(ctx, 54, y - 6, 10, 10, PAL.boardLight);
  disc(ctx, 88, y, 4.6, PAL.noodleRed);
  ctx.fillStyle = mode === 'night' ? 'rgba(239,230,207,0.2)' : 'rgba(239,230,207,0.35)';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(34 + i * 14 + Math.sin(state.tick * 0.08 + i) * 2, y + 21 + (i % 2) * 3, 9, 1.8);
  }
  const bx = 332 + Math.sin(state.tick * 0.05) * 2;
  disc(ctx, bx, 212 + bob * 0.7, 6, PAL.boardDark);
  rect(ctx, bx - 6, 209.5 + bob * 0.7, 12, 2, PAL.brassDark);
  rect(ctx, bx - 6, 214.5 + bob * 0.7, 12, 2, PAL.brassDark);
}

function drawReflections(ctx, state, mode) {
  const lit = mode === 'night' || (mode === 'play' && (isDusk(state) || weatherOnDay(state, state.day) === 'FOG'));
  if (!lit) return;
  for (const berth of state.berths) {
    if (!berth.stall || !isOpen(berth)) continue;
    const cx = berth.centerX;
    ctx.fillStyle = berth.stall.good === 'noodle' ? 'rgba(196,71,54,0.4)' : 'rgba(240,193,74,0.45)';
    for (let i = 0; i < 6; i += 1) {
      const y = 172 + i * 7;
      const w = 16 - i * 1.6 + Math.sin(state.tick * 0.1 + i * 2) * 2;
      ctx.fillRect(cx - w / 2, y, w, 2.2);
    }
  }
}

function drawClerk(ctx, x, yBase, serving, tick, second) {
  const bob = serving ? Math.sin(tick * 0.4) * 1 : 0;
  rect(ctx, x - 6, yBase - 13 + bob, 12, 13, second ? PAL.waterLight : PAL.paper);
  rect(ctx, x - 6, yBase - 13 + bob, 12, 3, PAL.noodleRed);
  disc(ctx, x, yBase - 18 + bob, 5.2, PAL.skin);
  rect(ctx, x - 6, yBase - 24 + bob, 12, 3.4, PAL.brassLight);
  const armY = serving ? yBase - 9 + Math.sin(tick * 0.4) * 2 : yBase - 8;
  rect(ctx, x + 5, armY, 5.4, 2.6, PAL.skin);
}

function drawShelfPips(ctx, stall, x, y) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  const accent = stallType(stall.typeId).accent;
  for (let i = 0; i < cap; i += 1) {
    const px = x + (i % 12) * 4.4;
    const py = y + Math.floor(i / 12) * 5;
    ctx.fillStyle = i < have ? accent : 'rgba(27,23,20,0.35)';
    ctx.fillRect(px, py, 3, 3.6);
  }
}

function drawSign(ctx, berth, state) {
  const stall = berth.stall;
  const t = stallType(stall.typeId);
  const cx = berth.centerX;
  const w = textWidth(t.sign, 2) + 26;
  const x = cx - w / 2;
  const y = stall.typeId === 'net' ? 66 : 74;
  rect(ctx, cx - 2, y + 17, 4, 8, PAL.boardDark);
  drawPlaque(ctx, x, y, w, 17, 'wood');
  drawText(ctx, t.sign, x + 6, y + 2, 2, PAL.paper);
  drawArrow(ctx, x + w - 16, y + 3, demandArrow(weatherOnDay(state, state.day), stall.good), 2);
}

function drawLampKiosk(ctx, berth, state, serving) {
  const cx = berth.centerX;
  const stall = berth.stall;
  poly(ctx, [[cx - 33, 92], [cx + 33, 92], [cx + 19, 78], [cx - 19, 78]], PAL.waterLight);
  rect(ctx, cx - 33, 90, 66, 3, PAL.brassDark);
  rect(ctx, cx - 26, 92, 52, 60, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = cx - 18; x < cx + 26; x += 9) ctx.fillRect(x, 92, 1, 60);
  rect(ctx, cx - 21, 97, 42, 32, PAL.inkSoft);
  if (isOpen(berth)) {
    for (const [lx, ly] of [[cx - 12, 108], [cx, 103], [cx + 12, 108]]) {
      disc(ctx, lx, ly, 7.5, 'rgba(246,214,124,0.35)');
      disc(ctx, lx, ly, 4.2, PAL.lampGlow);
      rect(ctx, lx - 1, ly - 3, 2, 2, '#fff6d8');
      line(ctx, lx, 97, lx, ly - 4, PAL.ropeDim, 1);
    }
    drawClerk(ctx, cx + 3, 130, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx - 13, 130, serving, state.tick + 9, true);
  }
  rect(ctx, cx - 31, 129, 62, 4, PAL.boardLight);
  drawShelfPips(ctx, stall, cx - 27, 122);
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, berth, state.selectedBerth === berth.index);
}

function drawNoodleBarge(ctx, berth, state, serving) {
  const cx = berth.centerX;
  const stall = berth.stall;
  poly(ctx, [[cx - 47, 140], [cx + 47, 140], [cx + 38, 152], [cx - 38, 152]], PAL.boardDark);
  rect(ctx, cx - 40, 104, 80, 38, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = cx - 30; x < cx + 40; x += 10) ctx.fillRect(x, 104, 1, 38);
  poly(ctx, [[cx - 47, 105], [cx + 47, 105], [cx + 40, 91], [cx - 40, 91]], PAL.noodleRed);
  ctx.fillStyle = PAL.paper;
  for (let i = 0; i < 5; i += 1) ctx.fillRect(cx - 38 + i * 17, 94, 6, 9);
  rect(ctx, cx - 35, 109, 70, 26, PAL.inkSoft);
  if (isOpen(berth)) {
    disc(ctx, cx - 22, 127, 8.5, '#3a3f44');
    disc(ctx, cx - 22, 125, 6.5, PAL.paper);
    ctx.fillStyle = 'rgba(239,230,207,0.8)';
    for (let i = 0; i < 3; i += 1) {
      const sy = 115 - ((state.tick * 0.7 + i * 7) % 14);
      ctx.fillRect(cx - 26 + i * 4 + Math.sin(state.tick * 0.15 + i * 2) * 1.5, sy, 2, 4);
    }
    drawClerk(ctx, cx + 9, 136, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx - 6, 136, serving, state.tick + 9, true);
    for (let i = 0; i < 3; i += 1) drawGoodIcon(ctx, 'noodle', cx + 18 + i * 9, 128, 1);
  }
  rect(ctx, cx - 45, 135, 90, 4, PAL.boardLight);
  drawShelfPips(ctx, stall, cx - 42, 128);
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, berth, state.selectedBerth === berth.index);
}

function drawNetLoft(ctx, berth, state, serving) {
  const cx = berth.centerX;
  const stall = berth.stall;
  line(ctx, cx - 40, 152, cx, 74, PAL.boardDark, 5);
  line(ctx, cx + 40, 152, cx, 74, PAL.boardDark, 5);
  line(ctx, cx - 26, 103, cx + 26, 103, PAL.boardDark, 4);
  for (let i = 0; i < 5; i += 1) {
    line(ctx, cx + 4 + i * 5, 83 + i * 4, cx + 16 + i * 4, 119 + i * 2, 'rgba(228,212,176,0.55)', 1);
    line(ctx, cx + 6 + i * 5, 100 + i * 5, cx + 22 + i * 3, 88 + i * 5, 'rgba(228,212,176,0.55)', 1);
  }
  if (isOpen(berth)) {
    for (const [rx, ry] of [[cx - 17, 116], [cx - 2, 121], [cx + 13, 116]]) {
      ctx.strokeStyle = PAL.rope;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rx, ry, 6.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PAL.ropeDim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      line(ctx, rx, 103, rx, ry - 6, PAL.ropeDim, 1.2);
    }
    drawClerk(ctx, cx - 6, 137, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx + 12, 137, serving, state.tick + 9, true);
  }
  rect(ctx, cx - 26, 134, 52, 18, PAL.board);
  rect(ctx, cx - 26, 134, 52, 3, PAL.boardLight);
  line(ctx, cx - 26, 143, cx + 26, 143, PAL.boardDark, 1.4);
  drawShelfPips(ctx, stall, cx - 24, 127);
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, berth, state.selectedBerth === berth.index);
}

function drawShutter(ctx, berth) {
  const cx = berth.centerX;
  rect(ctx, cx - 35, 92, 70, 60, PAL.shutter);
  ctx.fillStyle = PAL.inkSoft;
  for (let y = 97; y < 152; y += 6) ctx.fillRect(cx - 35, y, 70, 1.6);
  rect(ctx, cx - 35, 92, 70, 3, PAL.ink);
  drawPlaque(ctx, cx - 39, 110, 78, 17, 'wood');
  drawTextCentered(ctx, 'CLOSED', cx, 112, 2, PAL.paper);
}

function drawEmptyBerth(ctx, berth, state, mode) {
  const cx = berth.centerX;
  rect(ctx, cx - 46, 102, 5, 50, PAL.boardDark);
  rect(ctx, cx + 41, 102, 5, 50, PAL.boardDark);
  disc(ctx, cx - 43, 100, 3, PAL.brassDark);
  disc(ctx, cx + 43, 100, 3, PAL.brassDark);
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 43, 104);
  ctx.quadraticCurveTo(cx, 116, cx + 43, 104);
  ctx.stroke();
  ctx.strokeStyle = state.selectedBerth === berth.index && mode === 'play' ? PAL.brassLight : 'rgba(228,212,176,0.5)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(cx - 40, 96, 80, 56);
  ctx.setLineDash([]);
  if (mode !== 'title') {
    drawPlaque(ctx, cx - 32, 104, 64, 15, 'wood');
    drawTextCentered(ctx, 'LEASE', cx, 106, 2, PAL.paper);
  }
  const costY = mode === 'title' ? 126 : 122;
  drawPlaque(ctx, cx - 34, costY, 68, 26, 'dark');
  STALL_ORDER.forEach((typeId, i) => {
    const t = stallType(typeId);
    drawText(ctx, t.goodName + ' ' + t.leaseCost, cx - 29, costY + 3 + i * 8, 1, PAL.rope);
  });
}

function drawStall(ctx, berth, state) {
  if (!berth.stall) return;
  const serving = state.customers.some(
    (c) => c.berthIndex === berth.index && c.state === 'serve' && c.serveProgress > 0,
  );
  if (berth.stall.typeId === 'lamp') drawLampKiosk(ctx, berth, state, serving);
  else if (berth.stall.typeId === 'noodle') drawNoodleBarge(ctx, berth, state, serving);
  else drawNetLoft(ctx, berth, state, serving);
  if (!isOpen(berth)) drawShutter(ctx, berth);
  if (state.selectedBerth === berth.index) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(berth.centerX - 50, 52, 100, 102);
    ctx.setLineDash([]);
  }
}

// Segment is readable at a glance: coat colour, hat shape, and a letter
// chip (L/S/T) pinned to the want bubble. Locals wear flat caps,
// strollers go bare-headed, tourists wear the wide brim.
function drawCustomer(ctx, customer, state) {
  const hop = customer.hopTimer > 0 ? -Math.sin(((9 - customer.hopTimer) / 9) * Math.PI) * 5 : 0;
  const walking = customer.state === 'walk' || customer.state === 'leave';
  const phase = state.tick * 0.35 + customer.bobPhase;
  const bob = walking ? Math.abs(Math.sin(phase)) * 1.2 : 0;
  const x = customer.x;
  const feetY = DECK_Y + hop - bob;
  const legA = walking && Math.sin(phase) > 0 ? 2.4 : 0;
  const legB = walking && Math.sin(phase) <= 0 ? 2.4 : 0;
  rect(ctx, x - 4, feetY - 8 + legA, 3, 8 - legA, PAL.inkSoft);
  rect(ctx, x + 1, feetY - 8 + legB, 3, 8 - legB, PAL.inkSoft);
  rect(ctx, x - 5, feetY - 23, 10, 16, customer.coat);
  rect(ctx, x - 5, feetY - 12, 10, 2, PAL.inkSoft);
  rect(ctx, x + 4, feetY - 20, 4.6, 2.4, PAL.skin);
  disc(ctx, x, feetY - 27, 4.2, PAL.skin);
  if (customer.hat === 1) {
    rect(ctx, x - 4, feetY - 32, 8, 3, PAL.brassDark);
    rect(ctx, x + 2, feetY - 30, 5, 1.6, PAL.brassDark);
  } else if (customer.hat === 2) {
    rect(ctx, x - 6.5, feetY - 30, 13, 2, PAL.boardDark);
    rect(ctx, x - 3, feetY - 34, 6, 4, PAL.boardDark);
  } else {
    ctx.fillStyle = PAL.inkSoft;
    ctx.beginPath();
    ctx.arc(x, feetY - 28, 4.2, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  if (customer.state === 'walk' || customer.state === 'queue' || customer.state === 'serve') {
    const bx = x - 9;
    const by = feetY - 50 - (customer.id % 3) * 3;
    rect(ctx, bx - 1, by - 1, 19, 15, PAL.ink);
    rect(ctx, bx, by, 17, 13, PAL.paper);
    poly(ctx, [[x - 2, by + 13], [x + 2, by + 13], [x, by + 17]], PAL.paper);
    drawGoodIcon(ctx, customer.want, bx + 5, by + 3, 1);
    const seg = segmentById(customer.segment);
    rect(ctx, bx + 13, by - 6, 9, 9, PAL.ink);
    rect(ctx, bx + 14, by - 5, 7, 7, seg.coat);
    drawText(ctx, seg.name[0], bx + 15, by - 5, 1, PAL.paper);
  }
}

function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    if (coin.t < 0) continue;
    for (const back of [6, 3, 0]) {
      const ghost = { ...coin, t: Math.max(0, coin.t - back) };
      const p = coinPos(ghost);
      const r = back === 0 ? 5.4 : 3.6;
      ctx.globalAlpha = back === 0 ? 1 : 0.32;
      disc(ctx, p.x, p.y, r, PAL.brassDark);
      disc(ctx, p.x, p.y, r - 1.1, PAL.brassLight);
      if (back === 0) {
        drawText(ctx, '$', p.x - 2.5, p.y - 3.5, 1, PAL.brassDark);
        rect(ctx, p.x - 3.4, p.y - 3.4, 2, 2, '#fff6d8');
        const frac = coin.t / coin.dur;
        if (frac > 0.2 && frac < 0.8) {
          ctx.strokeStyle = 'rgba(255,246,216,0.85)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x - 8, p.y);
          ctx.lineTo(p.x + 8, p.y);
          ctx.moveTo(p.x, p.y - 8);
          ctx.lineTo(p.x, p.y + 8);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawLabels(ctx, state) {
  for (const label of state.labels) {
    const age = LABEL_TICKS - label.ticks;
    const rise = age * 0.16;
    const w = textWidth(label.text, 1) + 8;
    const x = label.x - w / 2;
    const y = label.y - rise;
    ctx.globalAlpha = label.ticks < 14 ? label.ticks / 14 : 1;
    rect(ctx, x - 1, y - 1, w + 2, 13, label.kind === 'dear' ? PAL.down : PAL.ink);
    rect(ctx, x, y, w, 11, PAL.inkSoft);
    drawTextCentered(ctx, label.text, label.x, y + 2, 1, PAL.paper);
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx, state, mode) {
  drawSky(ctx, state, mode);
  drawDistantSea(ctx, state, mode);
  if (mode === 'play') {
    drawWeatherEffects(ctx, state);
    drawWeatherWord(ctx, state);
  }
  drawDeckAndWater(ctx, state, mode);
  drawReflections(ctx, state, mode);
  for (const berth of state.berths) {
    if (berth.stall) drawStall(ctx, berth, state);
    else drawEmptyBerth(ctx, berth, state, mode);
  }
  if (mode === 'play') {
    const sorted = [...state.customers].sort((a, b) => a.x - b.x);
    for (const customer of sorted) drawCustomer(ctx, customer, state);
    drawCoins(ctx, state);
    drawLabels(ctx, state);
    // No canvas END DAY sign: the brass END DAY button in the page
    // header (and the E key) ends the day, and the net loft keeps
    // its corner of the sky unobstructed.
  }
  if (mode === 'night') {
    ctx.fillStyle = 'rgba(10,16,30,0.42)';
    ctx.fillRect(0, 0, 384, 240);
    for (const berth of state.berths) {
      if (berth.stall && isOpen(berth) && berth.stall.good === 'lamp') {
        disc(ctx, berth.centerX, 104, 16, 'rgba(246,214,124,0.3)');
        disc(ctx, berth.centerX, 104, 6, PAL.lampGlow);
      }
    }
  }
}
