import { KoperasiUpgrades, ShelfStock } from '../types/game';

export const UPGRADE_KEYS = ['rak', 'kulkas', 'etalase', 'gudang'] as const;
export type UpgradeKey = (typeof UPGRADE_KEYS)[number];

/** Level 0 is "not bought yet"; 3 is fully upgraded. */
export type UpgradeLevels = KoperasiUpgrades;

export const MAX_UPGRADE_LEVEL = 3;

export const EMPTY_UPGRADES: UpgradeLevels = {
  rak: 0,
  kulkas: 0,
  etalase: 0,
  gudang: 0,
};

/**
 * Price of moving from the level at this index to the next one. Index 0 is
 * unused so the array reads as "cost to reach level N".
 */
export const UPGRADE_COST = [0, 40000, 90000, 180000] as const;

/** Per-level effects. Index is the level, so [0] is the un-upgraded game. */
const SHELF_CAPACITY = [100, 130, 160, 200] as const;

/** The largest a shelf can ever be, for validators that need one number. */
export const MAX_SHELF = SHELF_CAPACITY[SHELF_CAPACITY.length - 1];
const SNACK_DRAW = [10, 8, 6, 4] as const;
const EARNINGS_MULTIPLIER = [1, 1.1, 1.2, 1.35] as const;
const RESTOCK_BONUS = [0, 15, 30, 50] as const;

export interface UpgradeSpec {
  key: UpgradeKey;
  title: string;
  blurb: string;
  /** What the player gets at each level, for the shop card. */
  levelLabel: (level: number) => string;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'rak',
    title: 'Rak Tambahan',
    blurb: 'Rak yang lebih tinggi menampung lebih banyak barang sebelum penuh.',
    levelLabel: (l) => `Kapasitas rak ${SHELF_CAPACITY[clampLevel(l)]}`,
  },
  {
    key: 'kulkas',
    title: 'Kulkas Mini',
    blurb: 'Snack tetap segar, jadi lebih sedikit yang terbuang tiap pembeli.',
    levelLabel: (l) => `Snack terpakai ${SNACK_DRAW[clampLevel(l)]} per pembeli`,
  },
  {
    key: 'etalase',
    title: 'Etalase Rapi',
    blurb: 'Barang tertata membuat pembeli belanja lebih banyak sekali datang.',
    levelLabel: (l) =>
      `Pendapatan ×${EARNINGS_MULTIPLIER[clampLevel(l)].toFixed(2)}`,
  },
  {
    key: 'gudang',
    title: 'Gudang Belakang',
    blurb: 'Sekali belanja ke Pak Darto membawa pulang kardus lebih banyak.',
    levelLabel: (l) => `Kiriman +${35 + RESTOCK_BONUS[clampLevel(l)]} per rak`,
  },
];

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(level)));
}

export function normaliseUpgrades(value: unknown): UpgradeLevels {
  const raw = (value ?? {}) as Partial<Record<UpgradeKey, unknown>>;
  return {
    rak: clampLevel(Number(raw.rak ?? 0)),
    kulkas: clampLevel(Number(raw.kulkas ?? 0)),
    etalase: clampLevel(Number(raw.etalase ?? 0)),
    gudang: clampLevel(Number(raw.gudang ?? 0)),
  };
}

/** Cost of the NEXT level, or null when the track is already maxed. */
export function nextUpgradeCost(level: number): number | null {
  const current = clampLevel(level);
  if (current >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_COST[current + 1];
}

/**
 * What the co-op has sunk into its fittings. The ending grade counts this
 * alongside the till: without it, every upgrade would push the player toward
 * a worse ending, which would punish them for engaging with the one system
 * this is all for.
 */
export function investedValue(upgrades: UpgradeLevels): number {
  return UPGRADE_KEYS.reduce((total, key) => {
    const level = clampLevel(upgrades[key]);
    let spent = 0;
    for (let l = 1; l <= level; l++) spent += UPGRADE_COST[l];
    return total + spent;
  }, 0);
}

export function shelfCapacity(upgrades: UpgradeLevels): number {
  return SHELF_CAPACITY[clampLevel(upgrades.rak)];
}

export function earningsMultiplier(upgrades: UpgradeLevels): number {
  return EARNINGS_MULTIPLIER[clampLevel(upgrades.etalase)];
}

export function restockTopUp(upgrades: UpgradeLevels): number {
  return 35 + RESTOCK_BONUS[clampLevel(upgrades.gudang)];
}

/** Per-sale draw, with the fridge slowing only the snack shelf. */
export function saleDraw(upgrades: UpgradeLevels): ShelfStock {
  return {
    alatTulis: 6,
    snack: SNACK_DRAW[clampLevel(upgrades.kulkas)],
    atribut: 4,
  };
}

export interface PurchaseResult {
  ok: boolean;
  cash: number;
  upgrades: UpgradeLevels;
}

/**
 * Buying a level. Refuses silently when the track is maxed or the till is
 * short, returning the state unchanged, so a caller can hand the result
 * straight back into the save without branching.
 */
export function buyUpgrade(
  cash: number,
  upgrades: UpgradeLevels,
  key: UpgradeKey,
  /** The co-op's stage may hold the level lower than the track's own top. */
  cap: number = MAX_UPGRADE_LEVEL
): PurchaseResult {
  const level = clampLevel(upgrades[key]);
  const cost = nextUpgradeCost(level);
  if (cost === null || cash < cost || level >= cap) {
    return { ok: false, cash, upgrades };
  }
  return {
    ok: true,
    cash: cash - cost,
    upgrades: { ...upgrades, [key]: level + 1 },
  };
}
