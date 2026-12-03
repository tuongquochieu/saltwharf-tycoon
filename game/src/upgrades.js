// Four fittings money can buy beyond stock and wages.
// The rope gangway holds the crowd in a gale, the big shelf doubles a
// stall's stock, the second clerk's stool doubles serving speed, and the
// painted sign pulls more of every crowd segment down the boards.

export const UPGRADES = {
  gangway: {
    id: 'gangway',
    name: 'ROPE GANGWAY',
    short: 'ROPE UPGRADE',
    cost: 40,
    scope: 'pier',
    blurb: 'GALE-PROOF WALK',
  },
  shelf: {
    id: 'shelf',
    name: 'BIG SHELF',
    short: 'BIG SHELF',
    cost: 30,
    scope: 'stall',
    blurb: 'STOCK x2',
  },
  clerk2: {
    id: 'clerk2',
    name: 'SECOND CLERK',
    short: '2ND CLERK',
    cost: 50,
    scope: 'stall',
    blurb: 'SERVES x2 FAST',
  },
  sign: {
    id: 'sign',
    name: 'PAINTED SIGN',
    short: 'PAINTED SIGN',
    cost: 35,
    scope: 'pier',
    blurb: 'MORE FOOTFALL',
  },
};

export const UPGRADE_ORDER = ['gangway', 'shelf', 'clerk2', 'sign'];

export function hasUpgrade(state, upgradeId, berthIndex) {
  if (upgradeId === 'gangway') return state.gangway;
  if (upgradeId === 'sign') return state.paintedSign;
  const berth = state.berths[berthIndex];
  if (!berth || !berth.stall) return false;
  if (upgradeId === 'shelf') return berth.stall.shelfUpgraded;
  if (upgradeId === 'clerk2') return berth.stall.secondClerk;
  return false;
}

export function buyUpgrade(state, upgradeId, berthIndex) {
  const up = UPGRADES[upgradeId];
  if (!up) return false;
  if (hasUpgrade(state, upgradeId, berthIndex)) return false;
  if (up.scope === 'stall') {
    const berth = state.berths[berthIndex];
    if (!berth || !berth.stall) return false;
  }
  if (state.money < up.cost) return false;
  state.money -= up.cost;
  state.tally.upgrades += up.cost;
  if (upgradeId === 'gangway') state.gangway = true;
  else if (upgradeId === 'sign') state.paintedSign = true;
  else if (upgradeId === 'shelf') state.berths[berthIndex].stall.shelfUpgraded = true;
  else if (upgradeId === 'clerk2') {
    const stall = state.berths[berthIndex].stall;
    stall.secondClerk = true;
    if (stall.clerks < 2) stall.clerks = 2; // the stool arrives with a clerk on it
  }
  return true;
}

export function footfallBoost(state) {
  return state.paintedSign ? 1.45 : 1;
}

export function upgradeLabel(state, upgradeId, berthIndex) {
  const up = UPGRADES[upgradeId];
  if (hasUpgrade(state, upgradeId, berthIndex)) return up.short + ' OK';
  return up.short + ' - ' + up.cost;
}
