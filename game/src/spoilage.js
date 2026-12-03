// Noodles are cooked fresh and keep one extra day, no more.
// Bowls left from yesterday sell first today; whatever old stock is still
// sitting there at nightfall goes to the gulls, and the ledger names the
// loss so an over-bought crate is a visible mistake, not a silent one.

import { stallType } from './stallCatalog.js';

export function spoilOvernight(state) {
  let spoiledValue = 0;
  let spoiledBowls = 0;
  for (const berth of state.berths) {
    const stall = berth.stall;
    if (!stall || stall.good !== 'noodle') continue;
    spoiledBowls += stall.stockOld;
    spoiledValue += stall.stockOld * stallType(stall.typeId).stockCost;
    stall.stockOld = stall.stockFresh;
    stall.stockFresh = 0;
  }
  return { spoiledValue, spoiledBowls };
}

// Bowls that will spoil tonight if nobody buys them: the morning warning.
export function spoilageRisk(stall) {
  if (!stall || stall.good !== 'noodle') return 0;
  return stall.stockOld;
}

export function spoilageLine(record) {
  if (!record || record.spoiledBowls <= 0) return 'NO SPOILAGE - SHELF SOLD CLEAN';
  return record.spoiledBowls + ' BOWLS SPOILED - BUY FEWER NOODLES';
}
