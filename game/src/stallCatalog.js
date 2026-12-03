// The three trades that can hold a berth on the pier.
// Each stall sells exactly one good; the catalog fixes its lease, the
// wholesale price of one unit, a fair opening price and how much the
// shelf holds before the big-shelf upgrade doubles it.

export const CRATE_SIZE = 6; // stock arrives six units to a crate

export const STALL_TYPES = {
  lamp: {
    id: 'lamp',
    name: 'LAMP KIOSK',
    sign: 'LAMPS',
    good: 'lamp',
    goodName: 'LAMP',
    leaseCost: 90,
    stockCost: 2,
    basePrice: 6,
    shelfCap: 12,
    spoils: false,
    accent: '#f0c14a',
    accentDark: '#b98a24',
    tagline: 'FOG SELLS LAMPS',
  },
  noodle: {
    id: 'noodle',
    name: 'NOODLE BARGE',
    sign: 'NOODLES',
    good: 'noodle',
    goodName: 'NOODLE',
    leaseCost: 110,
    stockCost: 1,
    basePrice: 4,
    shelfCap: 12,
    spoils: true,
    accent: '#c44736',
    accentDark: '#8f2f22',
    tagline: 'RAIN SELLS NOODLES',
  },
  net: {
    id: 'net',
    name: 'NET LOFT',
    sign: 'COILS',
    good: 'coil',
    goodName: 'COIL',
    leaseCost: 80,
    stockCost: 2,
    basePrice: 5,
    shelfCap: 12,
    spoils: false,
    accent: '#e4d4b0',
    accentDark: '#a8915f',
    tagline: 'CLEAR SELLS COILS',
  },
};

export const STALL_ORDER = ['lamp', 'noodle', 'net'];
export const GOODS = ['lamp', 'noodle', 'coil'];

export function stallType(typeId) {
  return STALL_TYPES[typeId] || null;
}

export function typeForGood(good) {
  for (const id of STALL_ORDER) {
    if (STALL_TYPES[id].good === good) return STALL_TYPES[id];
  }
  return null;
}

export function basePriceOf(good) {
  const t = typeForGood(good);
  return t ? t.basePrice : 5;
}
