// ledger.js — the night reckoning. Sales, stock, spoilage, wages, leases and
// upgrades are named line by line, then the wharf decides: goal reached, broke,
// lease expired, or one more dawn.

import { GOAL_MONEY, LAST_DAY, emptyTally } from './pierSlots.js';
import { spoilOvernight } from './spoilage.js';
import { nightlyWages } from './wages.js';

export function closeDay(state) {
  const spoil = spoilOvernight(state);
  const wages = nightlyWages(state);
  const t = state.tally;
  t.spoilage = spoil.spoiledValue;
  t.wages = wages;
  state.money -= spoil.spoiledValue + wages;
  const net = t.sales - t.stockBought - t.spoilage - t.wages - t.leases - t.upgrades;
  const record = {
    day: state.day,
    sales: t.sales,
    stockBought: t.stockBought,
    spoilage: t.spoilage,
    spoiledBowls: spoil.spoiledBowls,
    wages: t.wages,
    leases: t.leases,
    upgrades: t.upgrades,
    sold: t.sold,
    refused: t.refused,
    walkedOff: t.walkedOff,
    net,
    moneyAfter: state.money,
  };
  state.lastLedger = record;
  state.customers = [];
  state.coins = [];
  state.labels = [];
  if (state.money < 0) {
    state.screen = 'lose';
    state.loseReason = 'THE TILL IS EMPTY';
  } else if (state.money >= GOAL_MONEY) {
    state.screen = 'win';
  } else if (state.day >= LAST_DAY) {
    state.screen = 'lose';
    state.loseReason = 'LEASE EXPIRED SHORT OF $1,500';
  } else {
    state.screen = 'ledger';
  }
  return record;
}

export function startNextDay(state) {
  state.day += 1;
  state.dayTick = 0;
  state.spawnTimer = 20;
  state.tally = emptyTally();
  for (const berth of state.berths) {
    if (berth.stall) {
      berth.stall.soldToday = 0;
      berth.stall.serveTimer = 0;
    }
  }
  state.screen = 'play';
}

export function ledgerHeadline(record) {
  const sign = record.net < 0 ? '-' : '+';
  return 'DAY ' + record.day + '  ' + sign + Math.abs(record.net);
}

export function moneyLine(state) {
  return 'MONEY $' + state.money + '  GOAL $' + GOAL_MONEY;
}
