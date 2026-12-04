// The night reckoning.
// Sales, stock, spoilage, wages, leases and upgrades are named line by
// line, the day is filed into the profit history the panels draw as bars,
// and then the wharf decides: goal reached, till empty, lease expired,
// or one more dawn. Segment counters ride along so a bad day can be read
// as "locals refused the noodle price", not just a smaller number.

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
    bySegment: JSON.parse(JSON.stringify(t.bySegment)),
    byStall: state.berths.map((b) => {
      if (!b.stall) return null;
      const seg = b.stall.segSold;
      const segTop = ['local', 'stroller', 'tourist'].reduce((a, id) => (seg[id] > seg[a] ? id : a), 'local');
      return { typeId: b.stall.typeId, sold: b.stall.soldToday, takings: b.stall.takingsToday, segTop: seg[segTop] > 0 ? segTop : null };
    }),
    net,
    moneyAfter: state.money,
  };
  state.lastLedger = record;
  state.history.push(record);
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
      berth.stall.takingsToday = 0;
      berth.stall.segSold = { local: 0, stroller: 0, tourist: 0 };
      berth.stall.serveTimer = 0;
    }
  }
  state.screen = 'play';
}

// The last N closed days as bar-chart data, oldest first, with the scale
// the bars should be drawn against. Today is not a bar until it closes.
export function profitHistory(state, count) {
  const rows = state.history.slice(-count);
  let scale = 40;
  for (const r of rows) scale = Math.max(scale, Math.abs(r.net));
  return { rows, scale };
}

// One explained loss line for the ledger panel: the biggest named cause.
export function lossExplanation(record) {
  if (!record) return '';
  if (record.net >= 0) {
    if (record.spoilage > 0) return 'STILL GREEN, BUT SPOILAGE BIT ' + record.spoilage;
    return 'A CLEAN DAY - KEEP THE PRICES WHERE THEY ARE';
  }
  if (record.spoilage >= record.wages && record.spoilage > 0) {
    return 'SPOILAGE ATE THE DAY - ' + record.spoiledBowls + ' BOWLS TO THE GULLS';
  }
  if (record.leases > 0) return 'LEASE DAY - THE STALL MUST EARN IT BACK';
  if (record.refused > record.sold) return 'PRICES BIT - MORE REFUSED THAN BOUGHT';
  if (record.walkedOff > record.sold) return 'CROWD WALKED - STAFF AND STOCK THE BERTHS';
  return 'WAGES AND STOCK OUTRAN THE TAKINGS';
}

export function paceLine(state) {
  const daysLeft = LAST_DAY - state.day;
  const need = GOAL_MONEY - state.money;
  if (need <= 0) return 'GOAL IN HAND';
  if (daysLeft <= 0) return 'NEED $' + need + ' TODAY';
  return 'NEED $' + need + ' IN ' + daysLeft + ' DAYS ($' + Math.ceil(need / daysLeft) + '/DAY)';
}
