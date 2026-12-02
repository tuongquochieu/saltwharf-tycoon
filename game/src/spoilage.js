// spoilage.js — noodles do not keep. Bowls bought yesterday sell first today;
// whatever is still old at nightfall goes to the gulls and the ledger names it.

import { stallType } from './stallCatalog.js';

export function spoilOvernight(state) {
  let spoiledValue = 0;
  let spoiledBowls = 0;
  for (const berth of state.berths) {
    const stall = berth.stall;
    if (!stall || stall.good !== 'noodle') continue;
    const t = stallType(stall.typeId);
    spoiledBowls += stall.stockOld;
    spoiledValue += stall.stockOld * t.stockCost;
    stall.stockOld = stall.stockFresh;
    stall.stockFresh = 0;
  }
  return { spoiledValue, spoiledBowls };
}

export function spoilageRisk(stall) {
  if (!stall || stall.good !== 'noodle') return 0;
  return stall.stockOld;
}
