// The canvas chrome: a 30px top bar of icon-paired plaques (coin and
// money, calendar and day, weather glyph and demand chips), hanging
// price tags, stock bars, and the morning demand notice - the card
// the harbour posts when the weather bends today's prices. Every
// number on the canvas is paired with an icon; every noun on the
// notice (FOG, LAMPS HOT, TOURISTS) is a named system in the sim.

import { panel9, plaque, scrim, rule } from './panel.js';
import { button } from './button.js';
import { blit, rect } from '../assets/atlas.js';
import { text, textBold, textCentered, textWidth } from '../assets/font.js';
import { PAL, GOOD_ACCENTS } from '../palette.js';
import { GOAL_MONEY, LAST_DAY, stockOf, shelfCapOf, berthSelling } from '../pierSlots.js';
import { priceTagRect } from '../priceTags.js';
import { suggestedPrice } from '../priceTags.js';
import { stallType, typeForGood, GOODS } from '../stallCatalog.js';
import { demandArrow, demandFor, demandWord, hottestGood, tomorrowWeather, weatherOnDay } from '../weatherDemand.js';
import { phaseName } from '../dayClock.js';

export function weatherIcon(weather) {
  return { FOG: 'fog', RAIN: 'rain', CLEAR: 'sun', GALE: 'gale' }[weather] || 'sun';
}

export function goodIcon(good) {
  return good; // lamp | noodle | coil map straight onto icon names
}

// One demand chip: good icon plus its weather arrow on an ink tile.
export function demandChip(ctx, x, y, good, weather) {
  const dir = demandArrow(weather, good);
  rect(ctx, x, y, 21, 11, PAL.inkSoft);
  rect(ctx, x, y, 21, 11, dir === 'up' ? 'rgba(127,176,105,0.35)' : dir === 'down' ? 'rgba(217,83,79,0.35)' : 'rgba(201,177,131,0.18)');
  rect(ctx, x, y, 21, 1, 'rgba(255,246,216,0.2)');
  blit(ctx, 'ui/icon-' + goodIcon(good), x + 2, y + 2);
  blit(ctx, 'ui/icon-arrow-' + dir, x + 12, y + 2);
}

// The top bar: money with its goal strip, day with its phase, weather
// with demand chips and tomorrow, then pause / speed / sound.
export function drawTopBar(ctx, state) {
  rect(ctx, 0, 0, 384, 30, PAL.inkSoft);
  rect(ctx, 0, 0, 384, 10, '#2c2016');
  rect(ctx, 0, 29, 384, 1, PAL.brass);
  // Money plaque (coins land here; it pulses when one arrives).
  panel9(ctx, 'brass', 4, 3, 104, 24);
  if (state.plaquePulse > 0) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 2.5, 106, 26);
  }
  blit(ctx, 'ui/icon-coin', 8, 5, { scale: 2 });
  const moneyText = '$' + state.money;
  if (textWidth(moneyText, 3) <= 76) {
    textBold(ctx, moneyText, 27, 4, 3, PAL.ink);
  } else {
    textBold(ctx, moneyText, 27, 9, 2, PAL.ink);
  }
  // Goal strip along the plaque's foot.
  rect(ctx, 9, 23, 94, 2, PAL.brassDeep);
  rect(ctx, 9, 23, Math.max(0, Math.min(94, Math.round((state.money / GOAL_MONEY) * 94))), 2, '#fff3c4');
  // Day plaque: ink so the paper figures hold their contrast.
  panel9(ctx, 'ink', 112, 3, 78, 24);
  blit(ctx, 'ui/icon-cal', 116, 5, { scale: 2 });
  textBold(ctx, state.day + '/' + LAST_DAY, 136, 4, 2, PAL.paper);
  text(ctx, phaseName(state), 136, 20, 1, PAL.rope);
  // Weather plaque with demand chips.
  const weather = weatherOnDay(state, state.day);
  panel9(ctx, 'ink', 194, 3, 122, 24);
  blit(ctx, 'ui/icon-' + weatherIcon(weather), 198, 5, { scale: 2 });
  textBold(ctx, weather, 218, 4, 2, PAL.paper);
  text(ctx, 'TMR ' + tomorrowWeather(state), 199, 20, 1, PAL.rope);
  demandChip(ctx, 252, 5, 'lamp', weather);
  demandChip(ctx, 273, 5, 'noodle', weather);
  demandChip(ctx, 294, 5, 'coil', weather);
  text(ctx, 'DEMAND', 262, 20, 1, PAL.ropeDim);
  // Controls.
  button(ctx, state, 320, 4, 18, 22, '', 'pause', null, { style: 'brass', icon: state.paused ? 'play' : 'pause', iconOnly: true });
  button(ctx, state, 340, 4, 20, 22, state.speed + 'X', 'speed', null, { style: 'brass', scale: 1 });
  button(ctx, state, 362, 4, 18, 22, '', 'mute', null, { style: 'brass', icon: state.muted ? 'mute' : 'snd', iconOnly: true, dim: state.muted });
}

// The hanging price tag: paper card at the stall's right shoulder,
// good icon and demand arrow stacked at its left edge, the price in
// bold beside them. It hangs from the sign, clear of the hero prop.
export function drawPriceTag(ctx, state, berth) {
  const stall = berth.stall;
  if (!stall) return;
  const r = priceTagRect(berth.index);
  const selected = state.selectedBerth === berth.index;
  rect(ctx, r.x + r.w / 2, r.y - 5, 1.6, 5, PAL.ropeDim);
  plaque(ctx, r.x, r.y, r.w, r.h, 'paper');
  if (selected) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
  }
  blit(ctx, 'ui/icon-' + goodIcon(stall.good), r.x + 3, r.y + 2);
  blit(ctx, 'ui/icon-arrow-' + demandArrow(weatherOnDay(state, state.day), stall.good), r.x + 3, r.y + 11);
  const tagText = '$' + stall.price;
  const scale = textWidth(tagText, 2) <= r.w - 14 ? 2 : 1;
  textBold(ctx, tagText, r.x + 13, r.y + Math.round((r.h - 7 * scale) / 2), scale, PAL.ink);
}

// Stock reads two ways: pips for the count, a bar for the glance.
export function drawStockBar(ctx, stall, x, y, w) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  const accent = stallType(stall.typeId).accent;
  rect(ctx, x - 1, y - 1, w + 2, 6, PAL.ink);
  rect(ctx, x, y, w, 4, 'rgba(27,23,20,0.55)');
  const frac = cap > 0 ? have / cap : 0;
  rect(ctx, x, y, Math.max(0, Math.round(w * frac)), 4, have === 0 ? PAL.down : accent);
  rect(ctx, x, y, Math.max(0, Math.round(w * frac)), 1, 'rgba(255,246,216,0.45)');
}

export function drawShelfPips(ctx, stall, x, y) {
  const cap = shelfCapOf(stall);
  const have = stockOf(stall);
  const accent = stallType(stall.typeId).accent;
  for (let i = 0; i < cap; i += 1) {
    const px = x + (i % 12) * 4;
    const py = y + Math.floor(i / 12) * 5;
    rect(ctx, px, py, 3, 4, i < have ? accent : 'rgba(27,23,20,0.35)');
  }
}

// ---- The morning demand notice ----
// Posted when a day opens: today's weather, the three demand rows
// with their multipliers, the crowd segment the hot good belongs to,
// and one real decision - raise the hot price, lease the missing
// stall, or rig the gangway against a gale. It never blocks the sim;
// it rides over the pier until dismissed or the morning passes.

const SEGMENT_LINES = {
  lamp: 'TOURISTS PAY UP FOR LAMPS',
  noodle: 'LOCALS FILL THE NOODLE QUEUE',
  coil: 'STROLLERS DRIFT TO THE COILS',
};

export function noticeFor(state) {
  const weather = weatherOnDay(state, state.day);
  if (weather === 'GALE') {
    return {
      kind: 'gale',
      title: 'GALE WARNING',
      weather,
      hot: null,
      berth: -1,
      line: state.gangway ? 'THE GANGWAY HOLDS THE CROWD' : 'THE PIER EMPTIES WITHOUT A GANGWAY',
    };
  }
  const hot = hottestGood(weather);
  const berth = berthSelling(state, hot);
  const empty = state.berths.find((b) => !b.stall);
  return {
    kind: 'demand',
    title: weather + ' DEMAND',
    weather,
    hot,
    berth: berth ? berth.index : -1,
    emptyBerth: empty ? empty.index : -1,
    typeId: typeForGood(hot).id,
    line: SEGMENT_LINES[hot],
  };
}

function demandRow(ctx, x, y, good, weather, hot) {
  const d = demandFor(weather, good);
  const word = demandWord(weather, good);
  if (hot) {
    rect(ctx, x - 4, y - 2, 252, 20, 'rgba(232,178,62,0.16)');
    rect(ctx, x - 4, y - 2, 252, 1.4, PAL.brassDark);
  }
  blit(ctx, 'ui/icon-' + goodIcon(good), x, y, { scale: 2 });
  if (hot) textBold(ctx, typeForGood(good).sign, x + 20, y + 1, 2, PAL.brassLight);
  else text(ctx, typeForGood(good).sign, x + 20, y + 1, 2, PAL.paper);
  blit(ctx, 'ui/icon-arrow-' + demandArrow(weather, good), x + 106, y, { scale: 2 });
  rect(ctx, x + 126, y + 5, 28, 6, 'rgba(27,23,20,0.5)');
  rect(ctx, x + 126, y + 5, Math.round(28 * Math.min(1, d / 2.3)), 6, GOOD_ACCENTS[good]);
  textBold(ctx, 'X' + d.toFixed(1), x + 158, y + 1, 2, PAL.paper);
  textBold(ctx, word, x + 208, y + 4, 1, word === 'HOT' ? PAL.up : word === 'COLD' ? PAL.down : PAL.ropeDim);
}

export function drawNotice(ctx, state) {
  const notice = noticeFor(state);
  const x = 56;
  const y = 31;
  const w = 272;
  const h = 178;
  scrim(ctx, 0.42);
  plaque(ctx, x, y, w, h, 'ink');
  // Title row: weather glyph at 24px, title, day chip. Long titles
  // step down a scale so the chip never collides.
  blit(ctx, 'ui/icon-' + weatherIcon(notice.weather), x + 10, y + 7, { scale: 3 });
  const titleScale = textWidth(notice.title, 3) <= 178 ? 3 : 2;
  textBold(ctx, notice.title, x + 40, y + (titleScale === 3 ? 10 : 13), titleScale, PAL.paper);
  rect(ctx, x + w - 46, y + 10, 34, 13, PAL.inkSoft);
  blit(ctx, 'ui/icon-cal', x + w - 43, y + 12);
  text(ctx, 'D' + state.day, x + w - 32, y + 13, 1, PAL.rope);
  rule(ctx, x + 12, y + 36, w - 24, PAL.brassDark);
  let ry = y + 44;
  if (notice.kind === 'demand') {
    for (const good of GOODS) {
      demandRow(ctx, x + 14, ry, good, notice.weather, good === notice.hot);
      ry += 20;
    }
    ry += 2;
    text(ctx, notice.line, x + 14, ry, 1, PAL.rope);
    ry += 12;
    const t = typeForGood(notice.hot);
    if (notice.berth >= 0) {
      const stall = state.berths[notice.berth].stall;
      textBold(ctx, t.sign + ' NOW $' + stall.price + ' - HINT $' + suggestedPrice(state, notice.berth), x + 14, ry, 1, PAL.paper);
    } else {
      text(ctx, 'NO ' + t.sign + ' STALL ON THE PIER', x + 14, ry, 1, PAL.down);
    }
    ry += 12;
    const tmr = tomorrowWeather(state);
    blit(ctx, 'ui/icon-' + weatherIcon(tmr), x + 14, ry - 1);
    text(ctx, 'TMR ' + tmr + ' - STOCK ' + typeForGood(hottestGood(tmr)).sign, x + 26, ry, 1, PAL.ropeDim);
  } else {
    text(ctx, 'FOOTFALL FALLS TO A TRICKLE', x + 14, ry, 1, PAL.paper);
    ry += 13;
    text(ctx, notice.line, x + 14, ry, 1, state.gangway ? PAL.up : PAL.down);
    ry += 13;
    for (const good of GOODS) {
      demandRow(ctx, x + 14, ry, good, notice.weather, false);
      ry += 20;
    }
    ry += 2;
    const tmr = tomorrowWeather(state);
    blit(ctx, 'ui/icon-' + weatherIcon(tmr), x + 14, ry - 1);
    text(ctx, 'TMR ' + tmr + ' - STOCK ' + typeForGood(hottestGood(tmr)).sign, x + 26, ry, 1, PAL.ropeDim);
  }
  // The decision row: one real action, one dismissal.
  const by = y + h - 30;
  if (notice.kind === 'demand' && notice.berth >= 0) {
    button(ctx, state, x + 12, by, 140, 22, 'RAISE $1', 'noticeRaise', null, { style: 'brass', scale: 2, icon: notice.hot, iconScale: 2 });
  } else if (notice.kind === 'demand' && notice.emptyBerth >= 0) {
    const t = typeForGood(notice.hot);
    button(ctx, state, x + 12, by, 140, 22, 'LEASE $' + t.leaseCost, 'noticeLease', null, { style: 'brass', scale: 2, icon: notice.hot, iconScale: 2, dim: state.money < t.leaseCost });
  } else if (notice.kind === 'gale' && !state.gangway) {
    button(ctx, state, x + 12, by, 140, 22, 'GANGWAY $40', 'noticeGangway', null, { style: 'brass', scale: 2, icon: 'coil', iconScale: 2, dim: state.money < 40 });
  } else {
    button(ctx, state, x + 12, by, 140, 22, 'PRICES SET', 'noticeDismiss', null, { style: 'brass', scale: 2, icon: 'check', iconScale: 2 });
  }
  button(ctx, state, x + 160, by, 100, 22, notice.kind === 'gale' ? 'RIDE IT OUT' : 'KEEP PRICES', 'noticeDismiss', null, { style: 'wood', scale: 1 });
}

export { textCentered, textWidth };
