// Saltwharf wakes up: canvas, input, the fixed-step loop, screen
// switching, the HTML panels that mirror the world, and the playtest
// hooks the shot scenes and tests drive. The simulation itself lives
// in the DOM-free modules; this shell only feeds it actions and time.

import { makePier, berthAtPoint, leaseStall, VIEW_W, VIEW_H, stockOf, shelfCapOf, GOAL_MONEY, LAST_DAY } from './pierSlots.js';
import { seedFromUrl } from './worldSeed.js';
import { nudgePrice, setPrice, buyStock, suggestedPrice, crateCost } from './priceTags.js';
import { hireClerk, fireClerk, crewLine } from './clerkShift.js';
import { buyUpgrade, hasUpgrade, UPGRADES } from './upgrades.js';
import { closeDay, startNextDay, profitHistory, lossExplanation, paceLine } from './ledger.js';
import { stepWorld, crowdCounts } from './customerWalk.js';
import { stallType } from './stallCatalog.js';
import { weatherOnDay, tomorrowWeather, forecastStrip, demandWord } from './weatherDemand.js';
import { spoilageLine, spoilageRisk } from './spoilage.js';
import { phaseName } from './dayClock.js';
import { drawScene } from './drawPier.js';
import { beginButtons } from './ui/button.js';
import { drawTopBar, drawNotice, noticeFor } from './ui/hud.js';
import { drawLedgerPanel } from './ui/nightLedger.js';
import { drawCover } from './scenes/coverScene.js';
import { atlasBakeMs, atlasFrameCount } from './assets/atlas.js';
import { drawTitle, drawEndCard } from './titleCard.js';
import { shotFromUrl, composeShot } from './shotDirector.js';
import { bleep, wakeAudio, setMuted } from './soundBleep.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const baseSeed = seedFromUrl(window.location.search);
let runSeed = baseSeed;
let state = makePier(runSeed);

const shot = shotFromUrl(window.location.search);
if (shot) composeShot(state, shot);
// Poster shots (cover key art, event notice, night ledger) fill the
// frame; the trade shot keeps the full HUD around the canvas.
if (shot === 'cover' || shot === 'event' || shot === 'pass' || shot === 'ledger') {
  document.body.classList.add('poster');
}
if (shot) document.body.classList.add('shot');

function onScreenChange() {
  if (state.screen === 'ledger') bleep('ledger');
  else if (state.screen === 'win') bleep('win');
  else if (state.screen === 'lose') bleep('lose');
}

// The morning demand notice rides over the pier until dismissed or
// the morning passes; it never blocks the sim underneath it.
let noticeDismissedDay = -1;
// The trade poster is the working pier, not the morning notice:
// the notice has been read and dismissed by the frozen moment.
if (shot === 'trade') noticeDismissedDay = state.day;

function noticeVisible() {
  if (state.screen !== 'play' || state.poster === 'cover') return false;
  if (state.noticeHold) return true;
  return state.dayTick < 1050 && noticeDismissedDay !== state.day;
}

function dismissNotice() {
  noticeDismissedDay = state.day;
  state.noticeHold = false;
}

function doAction(action, arg, berthIndex) {
  wakeAudio();
  const target = berthIndex === undefined ? state.selectedBerth : berthIndex;
  if (action === 'startGame') {
    state.screen = 'play';
    bleep('build');
  } else if (action === 'restart') {
    runSeed += 1;
    state = makePier(runSeed);
    noticeDismissedDay = -1;
    panelCache.clear();
  } else if (action === 'noticeRaise') {
    const notice = noticeFor(state);
    if (notice.berth >= 0 && nudgePrice(state, notice.berth, 1)) bleep('click');
    dismissNotice();
  } else if (action === 'noticeLease') {
    const notice = noticeFor(state);
    if (notice.emptyBerth >= 0 && leaseStall(state, notice.emptyBerth, notice.typeId)) bleep('build');
    else bleep('refuse');
    dismissNotice();
  } else if (action === 'noticeGangway') {
    if (buyUpgrade(state, 'gangway', -1)) bleep('build');
    else bleep('refuse');
    dismissNotice();
  } else if (action === 'noticeDismiss') {
    bleep('click');
    dismissNotice();
  } else if (action === 'pause') {
    state.paused = !state.paused;
    bleep('click');
  } else if (action === 'speed') {
    state.speed = state.speed === 1 ? 2 : 1;
    bleep('click');
  } else if (action === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
  } else if (action === 'select') {
    state.selectedBerth = target;
    bleep('click');
  } else if (action === 'lease') {
    if (leaseStall(state, target, arg)) bleep('build');
    else bleep('refuse');
  } else if (action === 'priceUp') {
    if (nudgePrice(state, target, 1)) bleep('click');
  } else if (action === 'priceDown') {
    if (nudgePrice(state, target, -1)) bleep('click');
  } else if (action === 'buyStock') {
    if (buyStock(state, target) > 0) bleep('buy');
    else bleep('refuse');
  } else if (action === 'hire') {
    if (hireClerk(state, target)) bleep('buy');
    else bleep('refuse');
  } else if (action === 'fire') {
    if (fireClerk(state, target)) bleep('walkoff');
  } else if (action === 'upgrade') {
    if (buyUpgrade(state, arg, target)) bleep('build');
    else bleep('refuse');
  } else if (action === 'endDay') {
    if (state.screen === 'play') {
      closeDay(state);
      onScreenChange();
    }
  } else if (action === 'nextDay') {
    if (state.screen === 'ledger') {
      startNextDay(state);
      bleep('click');
    }
  }
  syncPanels(true);
}

function gamePoint(event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - r.left) / r.width) * VIEW_W,
    y: ((event.clientY - r.top) / r.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = gamePoint(event);
});

canvas.addEventListener('pointerdown', (event) => {
  wakeAudio();
  if (state.frozen) return;
  const p = gamePoint(event);
  state.mouse = p;
  for (let i = state.buttons.length - 1; i >= 0; i -= 1) {
    const b = state.buttons[i];
    if (p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) {
      doAction(b.action, b.arg);
      return;
    }
  }
  if (state.screen === 'play') {
    const berth = berthAtPoint(state, p.x, p.y);
    state.selectedBerth = berth;
    if (berth >= 0) bleep('click');
    syncPanels(true);
  }
});

// Every HTML button carries data-act; card buttons also know their berth.
document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-act]');
  if (!btn || state.frozen) return;
  const card = btn.closest('[data-berth]');
  const berthIndex = card ? Number(card.dataset.berth) : undefined;
  if (berthIndex !== undefined && btn.dataset.act !== 'lease') state.selectedBerth = berthIndex;
  doAction(btn.dataset.act, btn.dataset.arg, berthIndex);
});

document.querySelectorAll('.card').forEach((card) => {
  card.addEventListener('click', (event) => {
    if (event.target.closest('[data-act]')) return;
    if (state.frozen) return;
    state.selectedBerth = Number(card.dataset.berth);
    syncPanels(true);
  });
});

window.addEventListener('keydown', (event) => {
  wakeAudio();
  if (state.frozen) return;
  const key = event.key;
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) {
    doAction('startGame');
    return;
  }
  if (state.screen === 'ledger' && key === 'Enter') {
    doAction('nextDay');
    return;
  }
  if ((state.screen === 'win' || state.screen === 'lose') && key === 'Enter') {
    doAction('restart');
    return;
  }
  if (state.screen !== 'play') return;
  if (key === '1' || key === '2' || key === '3') doAction('select', null, Number(key) - 1);
  else if (key === '+' || key === '=') doAction('priceUp');
  else if (key === '-') doAction('priceDown');
  else if (key === 'b' || key === 'B') doAction('buyStock');
  else if (key === 'h' || key === 'H') doAction('hire');
  else if (key === 'f' || key === 'F') doAction('fire');
  else if (key === 'e' || key === 'E') doAction('endDay');
  else if (key === ' ') {
    event.preventDefault();
    doAction('pause');
  } else if (key === 'm' || key === 'M') doAction('mute');
  else if (key === 'Escape') doAction('select', null, -1);
});

function drainEvents() {
  for (const e of state.events) bleep(e);
  state.events = [];
}

function render() {
  // The canvas backs at 768x480 device pixels; the world draws in
  // 384x240 logical pixels under this transform, so atlas sprites
  // (baked at 2x) land pixel-exact.
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  beginButtons(state);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
  } else if (state.screen === 'play') {
    if (state.poster === 'cover') {
      drawCover(ctx, state);
    } else if (state.poster === 'trade') {
      drawScene(ctx, state, 'play');
    } else {
      drawScene(ctx, state, 'play');
      drawTopBar(ctx, state);
      if (noticeVisible()) drawNotice(ctx, state);
    }
  } else if (state.screen === 'ledger') {
    drawScene(ctx, state, 'night');
    drawLedgerPanel(ctx, state);
  } else {
    drawEndCard(ctx, state);
  }
}

// ---- HTML panels: a crisp mirror of the world state ----

const el = (id) => document.getElementById(id);
const panelCache = new Map();

function setText(id, text) {
  if (panelCache.get(id) === text) return;
  panelCache.set(id, text);
  const node = el(id);
  if (node) node.textContent = text;
}

function setHtml(id, html) {
  const key = 'html:' + id;
  if (panelCache.get(key) === html) return;
  panelCache.set(key, html);
  const node = el(id);
  if (node) node.innerHTML = html;
}

function moneyText(n) {
  return (n < 0 ? '-$' : '$') + Math.abs(n);
}

function signedText(n) {
  return (n < 0 ? '-' : '+') + Math.abs(n);
}

function syncCards() {
  document.querySelectorAll('.card').forEach((card) => {
    const i = Number(card.dataset.berth);
    const berth = state.berths[i];
    card.classList.toggle('selected', state.selectedBerth === i);
    const name = card.querySelector('.cardName');
    const meta = card.querySelector('.cardMeta');
    const leaseRow = card.querySelector('.leaseRow');
    const stallRows = card.querySelector('.stallRows');
    const foot = card.querySelector('.cardFoot');
    if (!berth.stall) {
      delete card.dataset.good;
      name.textContent = 'BERTH ' + (i + 1);
      meta.textContent = 'Empty — lease a stall';
      leaseRow.hidden = false;
      stallRows.hidden = true;
      foot.textContent = 'Each stall sells one good.';
      card.querySelectorAll('[data-act="lease"]').forEach((btn) => {
        btn.disabled = state.screen !== 'play' || state.money < stallType(btn.dataset.arg).leaseCost;
      });
      return;
    }
    const stall = berth.stall;
    const t = stallType(stall.typeId);
    card.dataset.good = stall.good;
    name.textContent = t.name;
    meta.textContent = t.tagline + ' · sold ' + stall.soldToday + ' today (' + moneyText(stall.takingsToday) + ')';
    leaseRow.hidden = true;
    stallRows.hidden = false;
    card.querySelector('.priceVal').textContent = '$' + stall.price;
    card.querySelector('.hintVal').textContent = 'hint $' + suggestedPrice(state, i);
    card.querySelector('.stockVal').textContent = stockOf(stall) + '/' + shelfCapOf(stall);
    const fill = card.querySelector('.stockFill');
    if (fill) {
      const frac = shelfCapOf(stall) > 0 ? stockOf(stall) / shelfCapOf(stall) : 0;
      fill.style.width = Math.round(frac * 100) + '%';
      fill.classList.toggle('low', stockOf(stall) <= 3);
    }
    card.querySelector('.clerkVal').textContent = stall.clerks + (stall.secondClerk ? '/2' : '/1');
    const buyBtn = card.querySelector('[data-act="buyStock"]');
    buyBtn.textContent = 'BUY CRATE $' + crateCost(stall.typeId);
    buyBtn.disabled = stockOf(stall) >= shelfCapOf(stall) || state.money < crateCost(stall.typeId);
    const risk = spoilageRisk(stall);
    foot.innerHTML =
      crewLine(berth) +
      (risk > 0 ? ' · <span class="warn">' + risk + ' bowls spoil tonight</span>' : '') +
      (stockOf(stall) === 0 ? ' · <span class="warn">SOLD OUT</span>' : '');
  });
}

function syncLedger() {
  const rec = state.lastLedger;
  el('ledgerPanel').classList.toggle('hot', state.screen === 'ledger');
  el('nextDayBtn').disabled = state.screen !== 'ledger';
  if (!rec) {
    setHtml('ledgerBody', '<div class="note">No day closed yet. End a day to read the reckoning.</div>');
    setHtml('profitBars', '');
    setText('profitCap', '');
    return;
  }
  const row = (label, amount, cls) =>
    '<div class="lrow"><span>' + label + '</span><span class="' + cls + '">' + signedText(amount) + '</span></div>';
  let html = '<div class="lrow head"><span>DAY ' + rec.day + '</span><span class="' + (rec.net < 0 ? 'neg' : 'pos') + '">' + signedText(rec.net) + '</span></div>';
  html += row('SALES', rec.sales, 'pos');
  html += row('STOCK', -rec.stockBought, '');
  html += row('SPOILAGE', -rec.spoilage, rec.spoilage > 0 ? 'neg' : '');
  html += row('WAGES', -rec.wages, '');
  if (rec.leases > 0) html += row('LEASES', -rec.leases, '');
  if (rec.upgrades > 0) html += row('UPGRADES', -rec.upgrades, '');
  html += '<div class="note">Sold ' + rec.sold + ' · refused ' + rec.refused + ' · walked off ' + rec.walkedOff + '</div>';
  const seg = rec.bySegment || {};
  const segLine = (id, label) => label + ' ' + (seg[id] ? seg[id].sold : 0) + '/' + (seg[id] ? seg[id].refused : 0);
  html += '<div class="note">Bought/refused: ' + segLine('local', 'locals') + ' · ' + segLine('stroller', 'strollers') + ' · ' + segLine('tourist', 'tourists') + '</div>';
  html += '<div class="note' + (rec.net < 0 ? ' bad' : '') + '">' + lossExplanation(rec) + '</div>';
  html += '<div class="note">' + spoilageLine(rec) + '</div>';
  html += '<div class="lrow" style="margin-top:4px"><span>MONEY</span><span><b>' + moneyText(state.money) + '</b> / $' + GOAL_MONEY + '</span></div>';
  html += '<div class="note">Tomorrow: ' + tomorrowWeather(state) + ' · ' + paceLine(state) + '</div>';
  setHtml('ledgerBody', html);
  const { rows, scale } = profitHistory(state, 10);
  const bars = rows
    .map((r) => {
      const h = Math.max(3, Math.round((Math.abs(r.net) / scale) * 40));
      return '<div class="pbar"><div class="fill ' + (r.net < 0 ? 'down' : 'up') + '" style="height:' + h + 'px"></div><div class="d">D' + r.day + '</div></div>';
    })
    .join('');
  setHtml('profitBars', bars);
  setText('profitCap', rows.length ? 'last ' + signedText(rows[rows.length - 1].net) : '');
}

function syncPanels(force) {
  setText('moneyVal', moneyText(state.money));
  setText('dayVal', state.day + '/' + LAST_DAY);
  setText('phaseVal', state.screen === 'play' ? phaseName(state) : state.screen.toUpperCase());
  setText('weatherVal', weatherOnDay(state, state.day));
  setText('tmrVal', 'TMR ' + tomorrowWeather(state));
  const pct = Math.max(0, Math.min(100, (state.money / GOAL_MONEY) * 100));
  const fill = el('goalFill');
  if (fill) fill.style.width = pct.toFixed(1) + '%';
  setText('pauseBtn', state.paused ? 'RESUME' : 'PAUSE');
  setText('speedBtn', state.speed + 'X');
  setText('muteBtn', state.muted ? 'SND OFF' : 'SND ON');
  el('endDayBtn').disabled = state.screen !== 'play';
  el('startBar').classList.toggle('show', state.screen === 'title');
  el('endBar').classList.toggle('show', state.screen === 'win' || state.screen === 'lose');
  if (state.screen === 'win') setText('endText', 'Goal reached — the pier is yours at ' + moneyText(state.money) + ' on day ' + state.day + '.');
  if (state.screen === 'lose') setText('endText', state.loseReason + ' — ' + moneyText(state.money) + ' on day ' + state.day + '.');
  const counts = crowdCounts(state);
  setText('segLocal', counts.local + ' on pier');
  setText('segStroller', counts.stroller + ' on pier');
  setText('segTourist', counts.tourist + ' on pier');
  const seg = state.tally.bySegment;
  setText(
    'segToday',
    'Today bought/refused: locals ' + seg.local.sold + '/' + seg.local.refused +
      ' · strollers ' + seg.stroller.sold + '/' + seg.stroller.refused +
      ' · tourists ' + seg.tourist.sold + '/' + seg.tourist.refused,
  );
  const strip = forecastStrip(state, 5)
    .map((f, i) => '<div class="fchip w-' + f.weather.toLowerCase() + (i === 0 ? ' today' : '') + '">DAY ' + f.day + '<b>' + f.weather + '</b></div>')
    .join('');
  setHtml('forecastStrip', strip);
  const weather = weatherOnDay(state, state.day);
  setHtml(
    'demandToday',
    'Demand today: lamps <b>' + demandWord(weather, 'lamp') + '</b> · noodles <b>' + demandWord(weather, 'noodle') + '</b> · coils <b>' + demandWord(weather, 'coil') + '</b>',
  );
  const sel = state.selectedBerth;
  setText('upgradeFor', sel >= 0 && state.berths[sel].stall ? '— stall upgrades for ' + stallType(state.berths[sel].stall.typeId).name : '— select a stall for shelf/clerk');
  document.querySelectorAll('#upgradeBox [data-act="upgrade"]').forEach((btn) => {
    const id = btn.dataset.arg;
    const owned = hasUpgrade(state, id, sel);
    btn.classList.toggle('owned', owned);
    btn.disabled = owned || state.money < UPGRADES[id].cost || (UPGRADES[id].scope === 'stall' && (sel < 0 || !state.berths[sel].stall));
    const label = owned ? UPGRADES[id].name + ' - OWNED' : UPGRADES[id].name + ' — $' + UPGRADES[id].cost;
    if (btn.childNodes[0] && btn.childNodes[0].textContent !== label) btn.childNodes[0].textContent = label;
  });
  syncCards();
  syncLedger();
  if (force) panelCache.set('force', String(state.tick));
}

let last = performance.now();
let acc = 0;
let shotReady = false;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!state.frozen && !state.paused && state.screen === 'play') {
    acc += dt * state.speed;
    const step = 1 / 30;
    let n = 0;
    while (acc >= step && n < 10) {
      stepWorld(state);
      acc -= step;
      n += 1;
      if (state.screen !== 'play') {
        onScreenChange();
        acc = 0;
        break;
      }
    }
  }
  drainEvents();
  render();
  syncPanels(false);
  if (shot && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);

// Playtest hooks: the same actions the mouse, keys and panels drive.
window.saltwharf = {
  get state() {
    return state;
  },
  step(n) {
    for (let i = 0; i < n; i += 1) stepWorld(state);
    syncPanels(true);
  },
  snapshot() {
    return {
      screen: state.screen,
      money: state.money,
      day: state.day,
      poster: state.poster || null,
      notice: noticeVisible() ? noticeFor(state).title : null,
      atlasMs: atlasBakeMs,
      atlasFrames: atlasFrameCount,
      customers: state.customers.length,
      coins: state.coins.length,
      berths: state.berths.map((b) =>
        b.stall
          ? { type: b.stall.typeId, price: b.stall.price, clerks: b.stall.clerks, stock: stockOf(b.stall), sold: b.stall.soldToday }
          : null,
      ),
      ledger: state.lastLedger,
      history: state.history.map((r) => ({ day: r.day, net: r.net })),
    };
  },
  actions: {
    start: () => doAction('startGame'),
    select: (i) => doAction('select', null, i),
    lease: (i, type) => leaseStall(state, i, type),
    setPrice: (i, p) => setPrice(state, i, p),
    suggested: (i) => suggestedPrice(state, i),
    buyStock: (i) => buyStock(state, i),
    hire: (i) => hireClerk(state, i),
    fire: (i) => fireClerk(state, i),
    upgrade: (id, i) => buyUpgrade(state, id, i),
    endDay: () => doAction('endDay'),
    nextDay: () => doAction('nextDay'),
    noticeRaise: () => doAction('noticeRaise'),
    noticeLease: () => doAction('noticeLease'),
    noticeGangway: () => doAction('noticeGangway'),
    noticeDismiss: () => doAction('noticeDismiss'),
  },
};
