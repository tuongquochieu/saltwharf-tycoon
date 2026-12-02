// boot.js — Saltwharf wakes up: canvas, input, the fixed-step loop, screen
// switching, and the playtest hooks the shot scenes and tests drive.

import { makePier, berthAtPoint, leaseStall, VIEW_W, VIEW_H } from './pierSlots.js';
import { seedFromUrl } from './worldSeed.js';
import { nudgePrice, setPrice, buyStock } from './priceTags.js';
import { hireClerk, fireClerk } from './clerkShift.js';
import { buyUpgrade } from './upgrades.js';
import { closeDay, startNextDay } from './ledger.js';
import { stepWorld } from './customerWalk.js';
import { drawScene } from './drawPier.js';
import { beginButtons, drawHud, drawBerthBoard, drawLedger } from './drawPlaque.js';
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

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

function onScreenChange() {
  if (state.screen === 'ledger') bleep('ledger');
  else if (state.screen === 'win') bleep('win');
  else if (state.screen === 'lose') bleep('lose');
}

function doAction(action, arg) {
  wakeAudio();
  if (action === 'startGame') {
    state.screen = 'play';
    bleep('build');
  } else if (action === 'restart') {
    runSeed += 1;
    state = makePier(runSeed);
  } else if (action === 'pause') {
    state.paused = !state.paused;
    bleep('click');
  } else if (action === 'speed') {
    state.speed = state.speed === 1 ? 2 : 1;
    bleep('click');
  } else if (action === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
  } else if (action === 'closeBoard') {
    state.selectedBerth = -1;
    bleep('click');
  } else if (action === 'build') {
    if (leaseStall(state, state.selectedBerth, arg)) bleep('build');
    else bleep('refuse');
  } else if (action === 'priceUp') {
    if (nudgePrice(state, state.selectedBerth, 1)) bleep('click');
  } else if (action === 'priceDown') {
    if (nudgePrice(state, state.selectedBerth, -1)) bleep('click');
  } else if (action === 'buyStock') {
    if (buyStock(state, state.selectedBerth) > 0) bleep('buy');
    else bleep('refuse');
  } else if (action === 'hire') {
    if (hireClerk(state, state.selectedBerth)) bleep('buy');
  } else if (action === 'fire') {
    if (fireClerk(state, state.selectedBerth)) bleep('walkoff');
  } else if (action === 'upgrade') {
    if (buyUpgrade(state, arg, state.selectedBerth)) bleep('build');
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
  for (let i = state.buttons.length - 1; i >= 0; i--) {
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
  }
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
  if (key === '1' || key === '2' || key === '3') state.selectedBerth = Number(key) - 1;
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
  else if (key === 'Escape') state.selectedBerth = -1;
});

function drainEvents() {
  for (const e of state.events) bleep(e);
  state.events = [];
}

function render() {
  beginButtons(state);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
  } else if (state.screen === 'play') {
    drawScene(ctx, state, 'play');
    drawHud(ctx, state);
    drawBerthBoard(ctx, state);
  } else if (state.screen === 'ledger') {
    drawScene(ctx, state, 'night');
    drawLedger(ctx, state);
  } else {
    drawEndCard(ctx, state);
  }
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
  if (shot && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);

// Playtest hooks: the same actions the mouse and keys drive.
window.saltwharf = {
  get state() {
    return state;
  },
  step(n) {
    for (let i = 0; i < n; i++) stepWorld(state);
  },
  snapshot() {
    return {
      screen: state.screen,
      money: state.money,
      day: state.day,
      customers: state.customers.length,
      coins: state.coins.length,
      berths: state.berths.map((b) =>
        b.stall
          ? { type: b.stall.typeId, price: b.stall.price, clerks: b.stall.clerks, sold: b.stall.soldToday }
          : null,
      ),
      ledger: state.lastLedger,
    };
  },
  actions: {
    start: () => doAction('startGame'),
    select: (i) => {
      state.selectedBerth = i;
    },
    lease: (i, type) => leaseStall(state, i, type),
    setPrice: (i, p) => setPrice(state, i, p),
    buyStock: (i) => buyStock(state, i),
    hire: (i) => hireClerk(state, i),
    fire: (i) => fireClerk(state, i),
    upgrade: (id, i) => buyUpgrade(state, id, i),
    endDay: () => doAction('endDay'),
    nextDay: () => doAction('nextDay'),
  },
};
