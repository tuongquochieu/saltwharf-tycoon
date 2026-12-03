// The pier at a glance, composed from the atlas.
// Layer order: banded sky and far shore, foreground water with its
// boats, the deck on its pilings, three stalls with unmistakable
// silhouettes (lamp mast, noodle chimney, net A-frame), lantern
// strings in front of the awnings, the crowd walking the boards in
// segment colours with want bubbles overhead, coins arcing home,
// and the baked vignette over it all. The sky lives in skyline.js,
// the light in lighting.js, the furniture in props.js, the chrome
// in ui/ - this file conducts them and paints nothing itself.

import { blit, blitCentered, rect } from './assets/atlas.js';
import { text, textBold, textCentered, textWidth, textWidthTracked, textTracked } from './assets/font.js';
import { panel9, plaque } from './ui/panel.js';
import { drawPriceTag, drawStockBar, drawShelfPips } from './ui/hud.js';
import { PAL, WATER_BANDS, SEGMENT_COATS, GOOD_ACCENTS } from './palette.js';
import { DECK_Y } from './pierSlots.js';
import { stallType, STALL_ORDER } from './stallCatalog.js';
import { demandArrow, weatherOnDay } from './weatherDemand.js';
import { isOpen } from './clerkShift.js';
import { coinPos } from './coinFlight.js';
import { LABEL_TICKS, segmentById } from './customerWalk.js';
import { drawSky, drawWeatherEffects } from './skyline.js';
import { lampLevel, lampHalo, lightPool, drawReflections, drawWaterSparkle, drawGrade } from './lighting.js';
import { drawPosts, drawBunting, drawLanternStrings, drawCargo, drawBoats, drawGangway } from './props.js';

function drawWaterAndDeck(ctx, state, mode) {
  const bands = mode === 'night' ? WATER_BANDS.night : WATER_BANDS.day;
  bands.forEach((color, i) => {
    rect(ctx, 0, 166 + i * 15, 384, 16, color);
  });
  // Chop dashes riding the bands.
  const chop = mode === 'play' && weatherOnDay(state, state.day) === 'GALE' ? 12 : 7;
  ctx.fillStyle = 'rgba(127,200,214,0.45)';
  for (let row = 0; row < 4; row += 1) {
    const y = 178 + row * 15;
    for (let i = 0; i < 9; i += 1) {
      const x = (i * 47 + row * 31 + ((state.tick >> 3) * 5)) % 384;
      ctx.fillRect(x, y, chop, 2);
    }
  }
  // Pilings with cross-braces.
  for (let i = 0; i < 11; i += 1) {
    const x = 10 + i * 36;
    blit(ctx, 'prop/piling', x - 2, 164);
    if (i % 2 === 0 && i < 10) {
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 7, 196);
      ctx.lineTo(x + 36, 224);
      ctx.stroke();
    }
  }
  blit(ctx, 'deck/strip', 0, 148);
  drawPosts(ctx);
  drawBunting(ctx, state);
  // Stall-colour reflection ticks under each open berth: the water
  // answers the lanterns without becoming a textured sea.
  for (const berth of state.berths) {
    if (!berth.stall || !isOpen(berth)) continue;
    const accent = GOOD_ACCENTS[berth.stall.good];
    ctx.globalAlpha = mode === 'night' ? 0.5 : 0.32;
    for (let i = 0; i < 5; i += 1) {
      const tx = berth.centerX - 26 + ((i * 23 + ((state.tick >> 3) * 2)) % 44);
      rect(ctx, tx, 172 + i * 11, 9 - i, 2, accent);
    }
    ctx.globalAlpha = 1;
  }
}

// The painted sign, hung between the centre posts above the stall
// signs: the pier's name where it blocks nothing. It is the painted-
// sign upgrade made visible; the cover's wordmark plate replaces it.
function drawPaintedSign(ctx, state, level) {
  const x = 112;
  const y = 33;
  const w = 160;
  const h = 26;
  lightPool(ctx, 192, 156, 90, level);
  plaque(ctx, x, y, w, h, 'wood');
  textBold(ctx, 'SALTWHARF', 192 - textWidth('SALTWHARF', 2) / 2, y + 3, 2, PAL.brassLight);
  textCentered(ctx, 'LAMPS - NOODLES - COILS', 192, y + 18, 1, PAL.paper);
  for (const lx of [x + 8, x + w - 15]) {
    lampHalo(ctx, lx + 3, y + 12, 10, level);
    blit(ctx, 'prop/lantern-a', lx, y + 7);
  }
}

// The stall sign: wood plaque with the good's 16px hero icon, its
// name in tracked bold, and the 16px demand arrow. The icon copies
// the stall's signature prop, so sign and stall tell one story.
function drawSign(ctx, berth, state) {
  const stall = berth.stall;
  const t = stallType(stall.typeId);
  const cx = berth.centerX;
  const track = t.sign.length > 6 ? 0 : 1;
  const w = textWidthTracked(t.sign, 2, track) + 40;
  const x = Math.round(cx - w / 2);
  const y = 60;
  rect(ctx, cx - 2, y + 20, 4, 7, PAL.boardDark);
  plaque(ctx, x, y, w, 21, 'wood');
  blit(ctx, 'ui/icon-' + stall.good, x + 3, y + 3, { scale: 2 });
  textTracked(ctx, t.sign, x + 21, y + 4, 2, PAL.paper, track);
  blit(ctx, 'ui/icon-arrow-' + demandArrow(weatherOnDay(state, state.day), stall.good), x + w - 18, y + 3, { scale: 2 });
}

function drawClerks(ctx, berth, state, serving) {
  const stall = berth.stall;
  const cx = berth.centerX;
  const frame = serving ? 1 : 0;
  const bob = serving ? (state.tick >> 3) % 2 : 0;
  if (stall.typeId === 'lamp') {
    blit(ctx, 'person/clerk-' + frame, cx - 5, 99 - bob);
    if (stall.clerks > 1) blit(ctx, 'person/clerk2-' + frame, cx - 21, 99 - bob);
  } else if (stall.typeId === 'noodle') {
    blit(ctx, 'person/clerk-' + frame, cx + 1, 104 - bob);
    if (stall.clerks > 1) blit(ctx, 'person/clerk2-' + frame, cx - 14, 104 - bob);
  } else {
    blit(ctx, 'person/clerk-' + frame, cx - 14, 105 - bob);
    if (stall.clerks > 1) blit(ctx, 'person/clerk2-' + frame, cx + 4, 105 - bob);
  }
}

function drawStall(ctx, berth, state, level) {
  const stall = berth.stall;
  const cx = berth.centerX;
  const serving = state.customers.some(
    (c) => c.berthIndex === berth.index && c.state === 'serve' && c.serveProgress > 0,
  );
  const open = isOpen(berth);
  if (stall.typeId === 'lamp') {
    blit(ctx, 'stall/lamp', cx - 46, 56);
    if (open) {
      // Halos sit on the hero lanterns: mast pair, window trio,
      // counter lamp.
      lampHalo(ctx, cx - 40, 96, 11, level);
      lampHalo(ctx, cx - 29, 110, 11, level);
      lampHalo(ctx, cx - 14, 119, 11, level);
      lampHalo(ctx, cx + 3, 119, 11, level);
      lampHalo(ctx, cx + 20, 119, 11, level);
      lampHalo(ctx, cx + 34, 127, 10, level);
      drawClerks(ctx, berth, state, serving);
      lightPool(ctx, cx, 138, 36, level);
    }
    drawShelfPips(ctx, stall, cx - 20, 124);
    drawStockBar(ctx, stall, cx - 26, 141, 52);
  } else if (stall.typeId === 'noodle') {
    blit(ctx, 'stall/noodle', cx - 50, 60);
    if (open) {
      const frame = (state.tick >> 3) % 3;
      // Steam over the chimney and over the hero bowl.
      blit(ctx, 'fx/steam' + frame, cx + 21, 54, { alpha: 0.9 });
      blit(ctx, 'fx/steam' + ((frame + 1) % 3), cx + 2, 76, { alpha: 0.9 });
      blit(ctx, 'fx/steam' + ((frame + 2) % 3), cx - 31, 94, { alpha: 0.75 });
      lampHalo(ctx, cx + 20, 120, 9, level);
      lampHalo(ctx, cx + 29, 120, 9, level);
      drawClerks(ctx, berth, state, serving);
      lightPool(ctx, cx, 142, 38, level);
    }
    drawShelfPips(ctx, stall, cx - 32, 130);
    drawStockBar(ctx, stall, cx - 40, 143, 80);
  } else {
    blit(ctx, 'stall/net', cx - 50, 56);
    if (open) {
      const swing = Math.round(Math.sin(state.tick * 0.05) * 2);
      rect(ctx, cx - 30, 90, 1, 10 + 0, PAL.ropeDim);
      lampHalo(ctx, cx - 26 + swing, 106, 10, level);
      blit(ctx, 'prop/lantern-a', cx - 29 + swing, 100);
      drawClerks(ctx, berth, state, serving);
      lightPool(ctx, cx, 144, 30, level);
    }
    drawShelfPips(ctx, stall, cx - 24, 128);
    drawStockBar(ctx, stall, cx - 24, 144, 48);
  }
  if (!open) {
    blit(ctx, 'stall/shutter', cx - 50, 86);
    plaque(ctx, cx - 32, 106, 64, 17, 'wood');
    textCentered(ctx, 'CLOSED', cx, 108, 2, PAL.paper);
  }
  drawSign(ctx, berth, state);
  drawPriceTag(ctx, state, berth);
  if (state.selectedBerth === berth.index) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(cx - 52, 50, 104, 104);
    ctx.setLineDash([]);
  }
}

function drawEmptyBerth(ctx, berth, state, mode) {
  const cx = berth.centerX;
  rect(ctx, cx - 46, 102, 5, 50, PAL.boardDark);
  rect(ctx, cx + 41, 102, 5, 50, PAL.boardDark);
  blit(ctx, 'fx/shadow', cx - 46, 148);
  blit(ctx, 'fx/shadow', cx + 38, 148);
  ctx.strokeStyle = PAL.ropeDim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 43, 104);
  ctx.quadraticCurveTo(cx, 116, cx + 43, 104);
  ctx.stroke();
  ctx.strokeStyle = state.selectedBerth === berth.index && mode === 'play' ? PAL.brassLight : 'rgba(228,212,176,0.5)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(cx - 40, 96, 80, 56);
  ctx.setLineDash([]);
  if (mode !== 'title') {
    plaque(ctx, cx - 32, 100, 64, 15, 'wood');
    textCentered(ctx, 'LEASE', cx, 102, 2, PAL.paper);
  }
  const boardY = mode === 'title' ? 128 : 119;
  plaque(ctx, cx - 42, boardY, 84, 29, 'ink');
  STALL_ORDER.forEach((typeId, i) => {
    const t = stallType(typeId);
    blit(ctx, 'ui/icon-' + t.good, cx - 37, boardY + 2 + i * 9);
    text(ctx, t.goodName + ' ' + t.leaseCost, cx - 26, boardY + 3 + i * 9, 1, PAL.rope);
  });
}

// Segment is readable at a glance: coat colour, hat silhouette, and a
// letter chip pinned to the want bubble. Locals wear flat caps,
// strollers go bare-headed, tourists wear the wide brim.
function drawCustomer(ctx, customer, state) {
  const hop = customer.hopTimer > 0 ? -Math.round(Math.sin(((9 - customer.hopTimer) / 9) * Math.PI) * 5) : 0;
  const walking = customer.state === 'walk' || customer.state === 'leave';
  const bob = walking ? ((state.tick >> 2) + customer.id) % 2 : 0;
  const x = Math.round(customer.x);
  const feetY = DECK_Y + hop - bob;
  blit(ctx, 'fx/shadow', x - 8, DECK_Y);
  let frame;
  if (customer.state === 'serve') frame = 2;
  else if (walking) frame = ((state.tick >> 2) + customer.id) % 2;
  else frame = 0;
  blit(ctx, 'person/' + customer.segment + '-' + frame, x - 8, feetY - 36);
  if (customer.state === 'walk' || customer.state === 'queue' || customer.state === 'serve') {
    // Bubbles ride high, over the awning band, so they never cover
    // the stalls' hero props at counter height.
    const bx = x - 10;
    const by = feetY - 68 - (customer.id % 3) * 3;
    blit(ctx, 'ui/bubble', bx, by);
    blit(ctx, 'ui/icon-' + customer.want, bx + 6, by + 3);
    rect(ctx, bx + 15, by - 6, 9, 9, PAL.ink);
    rect(ctx, bx + 16, by - 5, 7, 7, SEGMENT_COATS[customer.segment]);
    text(ctx, segmentById(customer.segment).name[0], bx + 17, by - 5, 1, PAL.paper);
  }
}

function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    if (coin.t < 0) continue;
    for (const back of [6, 3]) {
      const ghost = { ...coin, t: Math.max(0, coin.t - back) };
      const p = coinPos(ghost);
      blitCentered(ctx, 'fx/coin', Math.round(p.x), Math.round(p.y), { alpha: 0.3 });
    }
    const p = coinPos(coin);
    const frac = coin.t / coin.dur;
    lampHalo(ctx, p.x, p.y, 8, 0.5);
    blitCentered(ctx, frac > 0.2 && frac < 0.8 ? 'fx/coin-spark' : 'fx/coin', Math.round(p.x), Math.round(p.y));
  }
}

function drawLabels(ctx, state) {
  for (const label of state.labels) {
    const age = LABEL_TICKS - label.ticks;
    const rise = Math.round(age * 0.16);
    const w = textWidth(label.text, 1) + 8;
    const x = Math.round(label.x - w / 2);
    const y = Math.round(label.y - rise);
    if (label.ticks < 14) ctx.globalAlpha = Math.round((label.ticks / 14) * 10) / 10;
    rect(ctx, x - 1, y - 1, w + 2, 13, label.kind === 'dear' ? PAL.down : PAL.ink);
    rect(ctx, x, y, w, 11, PAL.inkSoft);
    textCentered(ctx, label.text, label.x, y + 2, 1, PAL.paper);
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx, state, mode) {
  const level = lampLevel(state, mode);
  drawSky(ctx, state, mode);
  drawWaterAndDeck(ctx, state, mode);
  drawReflections(ctx, state, mode);
  drawBoats(ctx, state, mode);
  drawWaterSparkle(ctx, state, mode);
  for (const berth of state.berths) {
    if (berth.stall) drawStall(ctx, berth, state, level);
    else drawEmptyBerth(ctx, berth, state, mode);
  }
  if (mode === 'play' || mode === 'cover') {
    drawLanternStrings(ctx, state, level);
    drawCargo(ctx);
    if (state.gangway) drawGangway(ctx);
    drawWeatherEffects(ctx, state);
    const sorted = [...state.customers].sort((a, b) => a.x - b.x);
    for (const customer of sorted) drawCustomer(ctx, customer, state);
    drawCoins(ctx, state);
    if (mode === 'play' && state.paintedSign) drawPaintedSign(ctx, state, level);
    drawLabels(ctx, state);
  }
  if (mode === 'night') {
    drawCargo(ctx);
    rect(ctx, 0, 0, 384, 240, 'rgba(10,16,30,0.42)');
    for (const berth of state.berths) {
      if (berth.stall && isOpen(berth) && berth.stall.good === 'lamp') {
        lampHalo(ctx, berth.centerX, 112, 26, 0.9);
        blitCentered(ctx, 'ui/icon-lamp', berth.centerX, 112, { scale: 2 });
      }
    }
    if (state.paintedSign) drawPaintedSign(ctx, state, level);
  }
  if (mode === 'title') {
    drawCargo(ctx);
  }
  drawGrade(ctx, state, mode);
}

export { panel9 };
