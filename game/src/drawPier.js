// The pier at a glance.
// A graded dusk sky over a far shore, three berths with unmistakable
// silhouettes (lamp kiosk, noodle barge, net loft), bunting and
// lantern strings overhead, the crowd walking the boards in segment
// colours - teal locals, rust strollers, plum tourists - coins
// arcing home, and the water working underneath with reflections.
// The sky lives in skyline.js, the light in lighting.js, the
// furniture in props.js; this file conducts them.

import { drawText, drawTextCentered, drawTextCenteredShadowed, textWidth } from './bitmapFont.js';
import { PAL, drawPlaque, drawGoodIcon, drawArrow, drawPriceTag, drawDemandChip } from './drawPlaque.js';
import { DECK_Y, stockOf, shelfCapOf } from './pierSlots.js';
import { stallType, STALL_ORDER } from './stallCatalog.js';
import { demandArrow, tomorrowWeather, weatherOnDay } from './weatherDemand.js';
import { isOpen } from './clerkShift.js';
import { coinPos } from './coinFlight.js';
import { LABEL_TICKS, segmentById } from './customerWalk.js';
import { drawSky, drawWeatherEffects, glow } from './skyline.js';
import { lampLevel, lampHalo, lightPool, drawReflections, drawWaterSparkle, drawGrade } from './lighting.js';
import { drawBunting, drawLanternStrings, drawCargo, drawBoats } from './props.js';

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

function drawWeatherGlyph(ctx, weather, x, y, color) {
  if (weather === 'FOG') {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 30, 3.6);
    ctx.fillRect(x + 5, y + 7, 25, 3.6);
    ctx.fillRect(x, y + 14, 30, 3.6);
  } else if (weather === 'RAIN') {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x + i * 7, y + (i % 2) * 4, 2.4, 10);
  } else if (weather === 'GALE') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + i * 7);
      ctx.quadraticCurveTo(x + 16, y + i * 7 - 5, x + 30, y + i * 7);
      ctx.stroke();
    }
  } else {
    glow(ctx, x + 15, y + 9, 13, 'rgba(255,214,120,0.5)', 'rgba(255,214,120,0)');
    disc(ctx, x + 15, y + 9, 5.4, PAL.brassLight);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, x + 15 + Math.cos(a) * 8.4, y + 9 + Math.sin(a) * 8.4, x + 15 + Math.cos(a) * 12, y + 9 + Math.sin(a) * 12, PAL.brassLight, 2);
    }
  }
}

// The weather rides in a harbour badge pinned under the HUD strip:
// word, glyph and tomorrow, clear of the stall signs below it.
function drawWeatherBadge(ctx, state) {
  const weather = weatherOnDay(state, state.day);
  const sway = weather === 'GALE' ? Math.sin(state.tick * 0.12) * 1.6 : 0;
  const color = weather === 'FOG' ? '#f4f8fa' : weather === 'RAIN' ? '#dcebf2' : weather === 'GALE' ? '#e8e2d4' : '#fff3c4';
  const wordW = textWidth(weather, 3);
  const w = wordW + 52;
  drawPlaque(ctx, 8 + sway, 34, w, 34, 'dark');
  drawText(ctx, weather, 15 + sway, 37, 3, color);
  drawWeatherGlyph(ctx, weather, 21 + sway + wordW, 38, color);
  drawText(ctx, 'TMR ' + tomorrowWeather(state), 15 + sway, 60, 1, PAL.ropeDim);
}

function drawDeckAndWater(ctx, state, mode) {
  const level = lampLevel(state, mode);
  // Water: graded deep, with the chop and the sparkle.
  const wg = ctx.createLinearGradient(0, 166, 0, 240);
  wg.addColorStop(0, mode === 'night' ? '#0e2438' : '#1d4e63');
  wg.addColorStop(1, mode === 'night' ? '#081826' : PAL.waterDeep);
  ctx.fillStyle = wg;
  ctx.fillRect(0, 166, 384, 74);
  const chop = mode === 'play' && weatherOnDay(state, state.day) === 'GALE' ? 2.4 : 1;
  ctx.fillStyle = 'rgba(127,200,214,0.5)';
  for (let row = 0; row < 4; row += 1) {
    const y = 178 + row * 15;
    for (let i = 0; i < 9; i += 1) {
      const x = (i * 47 + row * 31 + ((state.tick >> 3) * 5)) % 384;
      ctx.fillRect(x, y, 7 * chop, 2);
    }
  }
  // Pilings with cross-braces and wet collars at the waterline.
  for (let i = 0; i < 11; i += 1) {
    const x = 10 + i * 36;
    rect(ctx, x, 164, 7, 76, PAL.inkSoft);
    rect(ctx, x, 164, 2, 76, PAL.boardDark);
    rect(ctx, x - 1, 168, 9, 3, 'rgba(127,200,214,0.35)');
    if (i % 2 === 0 && i < 10) line(ctx, x + 7, 196, x + 36, 224, PAL.inkSoft, 3);
  }
  // The deck: planks with a lit top edge and nail heads.
  const dg = ctx.createLinearGradient(0, 148, 0, 166);
  dg.addColorStop(0, PAL.boardLight);
  dg.addColorStop(0.35, PAL.board);
  dg.addColorStop(1, PAL.boardDark);
  ctx.fillStyle = dg;
  ctx.fillRect(0, 148, 384, 18);
  rect(ctx, 0, 148, 384, 2, '#d9a868');
  rect(ctx, 0, 162, 384, 4, '#54371f');
  ctx.fillStyle = 'rgba(27,23,20,0.4)';
  for (let x = 8; x < 384; x += 16) {
    ctx.fillRect(x, 150, 1, 14);
    ctx.fillRect(x + 5, 151, 1.4, 1.4);
    ctx.fillRect(x + 5, 159, 1.4, 1.4);
  }
  // Posts carrying the bunting and lantern strings, lamp-topped.
  for (const px of [12, 130, 252, 370]) {
    rect(ctx, px, 84, 5, 68, PAL.boardDark);
    rect(ctx, px, 84, 1.8, 68, PAL.boardLight);
    disc(ctx, px + 2.5, 82, 3.4, PAL.brassDark);
    lampHalo(ctx, px + 2.5, 82, 10, level * 0.8, true);
  }
  drawBunting(ctx, state, level);
  drawLanternStrings(ctx, state, level);
  if (state.gangway) {
    ctx.strokeStyle = PAL.rope;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(2, 144);
    ctx.lineTo(382, 144);
    ctx.stroke();
    ctx.strokeStyle = PAL.ropeDim;
    ctx.lineWidth = 1;
    for (let x = 10; x < 384; x += 18) line(ctx, x, 144, x, 149, PAL.ropeDim, 1);
  }
  drawCargo(ctx, state);
  drawBoats(ctx, state, mode);
}

// The painted sign is the pier's billboard: two-tone name big enough
// to read across the harbour, trades underneath, lanterns at both
// ends spilling light on the boards.
function drawPaintedSign(ctx, state, level) {
  if (state.posterCover) return; // cover wordmark rides in the top band
  const x = 92;
  const y = 147;
  const w = 200;
  const h = 34;
  lightPool(ctx, 192, 162, 120, level);
  drawPlaque(ctx, x, y, w, h, 'wood');
  drawTextCenteredShadowed(ctx, 'SALTWHARF', 192, y + 4, 3, PAL.brassLight, PAL.ink);
  drawTextCentered(ctx, 'LAMPS - NOODLES - COILS', 192, y + 24, 1, PAL.paper);
  for (const lx of [x + 9, x + w - 9]) {
    lampHalo(ctx, lx, y + 16, 11, level, true);
    rect(ctx, lx - 2.4, y + 12.4, 4.8, 6.4, PAL.lampGlow);
    rect(ctx, lx - 1, y + 13.6, 2, 4, '#fff6d8');
    rect(ctx, lx - 2.8, y + 11.6, 5.6, 1.2, PAL.inkSoft);
  }
}

function drawClerk(ctx, x, yBase, serving, tick, second) {
  const bob = serving ? Math.sin(tick * 0.4) * 1 : 0;
  ctx.fillStyle = 'rgba(27,23,20,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, yBase + 1.4, 7, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, x - 6, yBase - 13 + bob, 12, 13, second ? PAL.waterLight : PAL.paper);
  rect(ctx, x - 6, yBase - 13 + bob, 12, 3, PAL.noodleRed);
  rect(ctx, x - 6, yBase - 13 + bob, 3, 13, 'rgba(255,246,216,0.35)');
  disc(ctx, x, yBase - 18 + bob, 5.2, PAL.skin);
  rect(ctx, x - 6, yBase - 24 + bob, 12, 3.4, PAL.brassLight);
  const armY = serving ? yBase - 9 + Math.sin(tick * 0.4) * 2 : yBase - 8;
  rect(ctx, x + 5, armY, 5.4, 2.6, PAL.skin);
}

// Stock reads two ways: pips for the count, a bar for the glance.
function drawStockBar(ctx, stall, x, y, w) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  const accent = stallType(stall.typeId).accent;
  rect(ctx, x - 1, y - 1, w + 2, 6, PAL.ink);
  rect(ctx, x, y, w, 4, 'rgba(27,23,20,0.55)');
  const frac = cap > 0 ? have / cap : 0;
  rect(ctx, x, y, Math.max(0, Math.round(w * frac)), 4, have === 0 ? PAL.down : accent);
  rect(ctx, x, y, Math.max(0, Math.round(w * frac)), 1.4, 'rgba(255,246,216,0.45)');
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
  const w = textWidth(t.sign, 2) + 28;
  const x = cx - w / 2;
  const y = stall.typeId === 'net' ? 64 : 72;
  rect(ctx, cx - 2, y + 18, 4, 8, PAL.boardDark);
  drawPlaque(ctx, x, y, w, 18, 'wood');
  drawGoodIcon(ctx, stall.good, x + 5, y + 5, 1);
  drawText(ctx, t.sign, x + 15, y + 3, 2, PAL.paper);
  drawArrow(ctx, x + w - 16, y + 4, demandArrow(weatherOnDay(state, state.day), stall.good), 2);
}

function awning(ctx, cx, y, w, colorA, colorB) {
  poly(ctx, [[cx - w / 2 - 4, y + 12], [cx + w / 2 + 4, y + 12], [cx + w / 2 - 8, y], [cx - w / 2 + 8, y]], colorA);
  ctx.fillStyle = colorB;
  const stripes = 6;
  for (let i = 0; i < stripes; i += 2) {
    const sx = cx - w / 2 + (i / stripes) * w;
    poly(ctx, [[sx, y + 12], [sx + w / stripes, y + 12], [sx + w / stripes - 2, y + 1], [sx + 2, y + 1]], colorB);
  }
  // Scalloped valance along the awning's front edge.
  ctx.fillStyle = colorA;
  for (let x = cx - w / 2 - 2; x < cx + w / 2 + 2; x += 7) {
    ctx.beginPath();
    ctx.arc(x + 3.5, y + 12, 3.5, 0, Math.PI);
    ctx.fill();
  }
  rect(ctx, cx - w / 2 - 4, y + 11, w + 8, 2, PAL.inkSoft);
}

function warmInterior(ctx, x, y, w, h, level) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#3a2a1a');
  g.addColorStop(1, '#241a12');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  if (level > 0.05) {
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(x + w / 2, y + h * 0.45, 2, x + w / 2, y + h * 0.45, w * 0.62);
    rg.addColorStop(0, `rgba(255,196,92,${(0.3 * level).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawLampKiosk(ctx, berth, state, serving, level) {
  const cx = berth.centerX;
  const stall = berth.stall;
  awning(ctx, cx, 80, 72, PAL.teal, PAL.paper);
  rect(ctx, cx - 28, 94, 56, 58, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = cx - 19; x < cx + 28; x += 9) ctx.fillRect(x, 94, 1, 58);
  rect(ctx, cx - 28, 94, 56, 3, PAL.boardLight);
  warmInterior(ctx, cx - 23, 99, 46, 31, level);
  if (isOpen(berth)) {
    // A row of five hanging lamps, each with its halo.
    for (let i = 0; i < 5; i += 1) {
      const lx = cx - 17 + i * 8.5;
      const ly = 108 + (i % 2) * 3.4;
      line(ctx, lx, 99, lx, ly - 4, PAL.ropeDim, 1);
      lampHalo(ctx, lx, ly, 10, level, i % 2 === 0);
      rect(ctx, lx - 2, ly - 3, 4, 5, PAL.lampGlow);
      rect(ctx, lx - 0.8, ly - 2, 1.6, 3, '#fff6d8');
    }
    lightPool(ctx, cx, 134, 34, level);
    drawClerk(ctx, cx + 3, 131, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx - 13, 131, serving, state.tick + 9, true);
  }
  rect(ctx, cx - 33, 130, 66, 4, PAL.boardLight);
  rect(ctx, cx - 33, 130, 66, 1.4, '#d9a868');
  drawShelfPips(ctx, stall, cx - 27, 120);
  drawStockBar(ctx, stall, cx - 26, 137, 52);
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, berth, state.selectedBerth === berth.index);
}

function drawNoodleBarge(ctx, berth, state, serving, level) {
  const cx = berth.centerX;
  const stall = berth.stall;
  poly(ctx, [[cx - 47, 140], [cx + 47, 140], [cx + 38, 152], [cx - 38, 152]], PAL.boardDark);
  rect(ctx, cx - 40, 104, 80, 38, PAL.board);
  ctx.fillStyle = PAL.boardDark;
  for (let x = cx - 30; x < cx + 40; x += 10) ctx.fillRect(x, 104, 1, 38);
  awning(ctx, cx, 92, 86, PAL.noodleRed, PAL.paper);
  warmInterior(ctx, cx - 35, 109, 70, 26, level);
  if (isOpen(berth)) {
    // The big pot, steaming hard enough to read across the harbour.
    disc(ctx, cx - 22, 128, 9, '#3a3f44');
    disc(ctx, cx - 22, 126, 7, PAL.paper);
    disc(ctx, cx - 22, 125.4, 4.6, '#f7e8c8');
    ctx.fillStyle = 'rgba(255,250,238,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const sy = 116 - ((state.tick * 0.7 + i * 6) % 16);
      const sx = cx - 27 + i * 3.6 + Math.sin(state.tick * 0.15 + i * 2) * 1.8;
      ctx.globalAlpha = 0.35 + 0.5 * (1 - (116 - sy) / 16);
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Hanging lantern pair over the counter.
    for (const lx of [cx + 24, cx + 33]) {
      line(ctx, lx, 109, lx, 114, PAL.ropeDim, 1);
      lampHalo(ctx, lx, 118, 9, level, true);
      rect(ctx, lx - 2.2, 114.4, 4.4, 6, PAL.noodleRed);
      rect(ctx, lx - 0.8, 116, 1.6, 3, '#ffd9a8');
    }
    drawClerk(ctx, cx + 9, 136, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx - 6, 136, serving, state.tick + 9, true);
    for (let i = 0; i < 3; i += 1) drawGoodIcon(ctx, 'noodle', cx + 18 + i * 9, 128, 1);
    lightPool(ctx, cx, 140, 38, level);
  }
  rect(ctx, cx - 45, 135, 90, 4, PAL.boardLight);
  rect(ctx, cx - 45, 135, 90, 1.4, '#d9a868');
  drawShelfPips(ctx, stall, cx - 42, 127);
  drawStockBar(ctx, stall, cx - 40, 142, 80);
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, berth, state.selectedBerth === berth.index);
}

function drawNetLoft(ctx, berth, state, serving, level) {
  const cx = berth.centerX;
  const stall = berth.stall;
  line(ctx, cx - 40, 152, cx, 74, PAL.boardDark, 5);
  line(ctx, cx + 40, 152, cx, 74, PAL.boardDark, 5);
  line(ctx, cx - 40, 152, cx, 74, PAL.boardLight, 1.6);
  line(ctx, cx - 26, 103, cx + 26, 103, PAL.boardDark, 4);
  line(ctx, cx - 32, 126, cx + 32, 126, PAL.boardDark, 3);
  // The drying net: a diamond mesh strung between the A-frames.
  ctx.strokeStyle = 'rgba(228,212,176,0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    line(ctx, cx + 2 + i * 5, 82 + i * 4, cx + 18 + i * 3.6, 120 + i * 1.6, 'rgba(228,212,176,0.55)', 1);
    line(ctx, cx + 4 + i * 5, 100 + i * 5, cx + 24 + i * 2.6, 86 + i * 5, 'rgba(228,212,176,0.55)', 1);
  }
  if (isOpen(berth)) {
    for (const [rx, ry] of [[cx - 19, 116], [cx - 4, 122], [cx + 11, 116], [cx + 22, 124]]) {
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
    // A work lantern swinging from the crossbeam.
    const swing = Math.sin(state.tick * 0.05) * 2.4;
    line(ctx, cx - 30, 103, cx - 30 + swing, 112, PAL.ropeDim, 1);
    lampHalo(ctx, cx - 30 + swing, 116, 10, level, true);
    rect(ctx, cx - 32.2 + swing, 112.4, 4.4, 6, PAL.lampGlow);
    drawClerk(ctx, cx - 6, 137, serving, state.tick, false);
    if (stall.clerks > 1) drawClerk(ctx, cx + 12, 137, serving, state.tick + 9, true);
    lightPool(ctx, cx, 142, 30, level);
  }
  rect(ctx, cx - 28, 134, 56, 18, PAL.board);
  rect(ctx, cx - 28, 134, 56, 3, PAL.boardLight);
  line(ctx, cx - 28, 143, cx + 28, 143, PAL.boardDark, 1.4);
  drawShelfPips(ctx, stall, cx - 24, 126);
  drawStockBar(ctx, stall, cx - 24, 145, 48);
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

function drawStall(ctx, berth, state, level) {
  if (!berth.stall) return;
  const serving = state.customers.some(
    (c) => c.berthIndex === berth.index && c.state === 'serve' && c.serveProgress > 0,
  );
  if (berth.stall.typeId === 'lamp') drawLampKiosk(ctx, berth, state, serving, level);
  else if (berth.stall.typeId === 'noodle') drawNoodleBarge(ctx, berth, state, serving, level);
  else drawNetLoft(ctx, berth, state, serving, level);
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
  ctx.fillStyle = 'rgba(27,23,20,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, DECK_Y + 2, 6.4, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  const legA = walking && Math.sin(phase) > 0 ? 2.4 : 0;
  const legB = walking && Math.sin(phase) <= 0 ? 2.4 : 0;
  rect(ctx, x - 4, feetY - 8 + legA, 3, 8 - legA, PAL.inkSoft);
  rect(ctx, x + 1, feetY - 8 + legB, 3, 8 - legB, PAL.inkSoft);
  rect(ctx, x - 5, feetY - 23, 10, 16, customer.coat);
  rect(ctx, x - 5, feetY - 23, 3, 16, 'rgba(255,246,216,0.22)');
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
      if (back === 0) glow(ctx, p.x, p.y, 11, 'rgba(255,214,120,0.4)', 'rgba(255,214,120,0)');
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

// Cover top band instead of the duplicated HUD: till, wordmark, demand.
function drawCoverBand(ctx, state, level) {
  drawPlaque(ctx, 28, 3, 52, 22, 'brass');
  disc(ctx, 54, 14, 5.4, PAL.brassDark);
  disc(ctx, 54, 14, 3.8, PAL.brassLight);
  drawText(ctx, '$', 51.5, 10.5, 1, PAL.brassDark);
  const w = textWidth('SALTWHARF', 2) + 34;
  const x = 192 - w / 2;
  drawPlaque(ctx, x, 4, w, 22, 'wood');
  drawTextCenteredShadowed(ctx, 'SALTWHARF', 192, 8, 2, PAL.brassLight, PAL.ink);
  for (const lx of [x + 8, x + w - 8]) lampHalo(ctx, lx, 15, 8, level, true);
  const weather = weatherOnDay(state, state.day);
  ['lamp', 'noodle', 'coil'].forEach((g, i) => drawDemandChip(ctx, 282 + i * 23, 4, g, weather));
  drawText(ctx, 'DEMAND', 298, 18, 1, PAL.inkSoft);
  rect(ctx, 0, 29, 384, 1, PAL.brassDark);
}

export function drawScene(ctx, state, mode) {
  const level = lampLevel(state, mode);
  drawSky(ctx, state, mode);
  drawDeckAndWater(ctx, state, mode);
  drawReflections(ctx, state, mode);
  drawWaterSparkle(ctx, state, mode);
  for (const berth of state.berths) {
    if (berth.stall) drawStall(ctx, berth, state, level);
    else drawEmptyBerth(ctx, berth, state, mode);
  }
  if (mode === 'play') {
    drawWeatherEffects(ctx, state);
    const sorted = [...state.customers].sort((a, b) => a.x - b.x);
    for (const customer of sorted) drawCustomer(ctx, customer, state);
    drawCoins(ctx, state);
    // The painted sign hangs on the pier's front face, in front of
    // the deck crowd - drawn late so its lettering stays clean.
    if (state.paintedSign) drawPaintedSign(ctx, state, level);
    drawLabels(ctx, state);
    drawGrade(ctx, state, mode);
    drawWeatherBadge(ctx, state);
    // Cover price plates last, over crowd and grade.
    if (state.posterCover) {
      for (const berth of state.berths) drawPriceTag(ctx, berth, state.selectedBerth === berth.index, true);
      drawCoverBand(ctx, state, level);
    }
    // No canvas END DAY sign: the brass END DAY button in the page
    // header (and the E key) ends the day, and the net loft keeps
    // its corner of the sky unobstructed.
  }
  if (mode === 'night') {
    ctx.fillStyle = 'rgba(10,16,30,0.42)';
    ctx.fillRect(0, 0, 384, 240);
    for (const berth of state.berths) {
      if (berth.stall && isOpen(berth) && berth.stall.good === 'lamp') {
        glow(ctx, berth.centerX, 104, 30, 'rgba(246,214,124,0.4)', 'rgba(246,214,124,0)');
        disc(ctx, berth.centerX, 104, 6, PAL.lampGlow);
      }
    }
    if (state.paintedSign) drawPaintedSign(ctx, state, level);
    drawGrade(ctx, state, mode);
  }
  if (mode === 'title') drawGrade(ctx, state, mode);
}
