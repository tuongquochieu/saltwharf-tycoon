// stallCatalog.js — the three stall types a berth can hold, their lease costs,
// the goods they sell, wholesale stock prices and shelf behaviour.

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
  },
};

export const STALL_ORDER = ['lamp', 'noodle', 'net'];

export const CRATE_SIZE = 6;

export function stallType(typeId) {
  return STALL_TYPES[typeId] || null;
}

export function stallForGood(good) {
  for (const id of STALL_ORDER) {
    if (STALL_TYPES[id].good === good) return STALL_TYPES[id];
  }
  return null;
}
