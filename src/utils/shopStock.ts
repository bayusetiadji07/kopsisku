import { ShelfStock } from '../types/game';

export const SHELF_KEYS = ['alatTulis', 'snack', 'atribut'] as const;
export type ShelfKey = (typeof SHELF_KEYS)[number];

export const SHELF_LABELS: Record<ShelfKey, string> = {
  alatTulis: 'Alat Tulis',
  snack: 'Snack',
  atribut: 'Atribut',
};

/**
 * What one served customer takes off the shelves. Snacks move fastest in a
 * school co-operative and uniform attributes slowest, so restocking is not a
 * single undifferentiated chore.
 */
export const SALE_DRAW: ShelfStock = { alatTulis: 6, snack: 10, atribut: 4 };

/** Shelf size before any upgrade. */
export const DEFAULT_CAPACITY = 100;

/** At or below this share of capacity, the shelf is worth warning about. */
export const LOW_SHELF_SHARE = 0.2;

export interface SaleOutcome {
  stock: ShelfStock;
  /** Shelves that were ALREADY empty when the customer arrived. */
  emptyShelves: ShelfKey[];
  /**
   * Share of the sale the co-op could actually fulfil, 0..1. An empty shelf
   * is a customer walking away with part of their list unbought, so it costs
   * the takings rather than blocking the transaction.
   */
  earningsFactor: number;
}

function clampShelf(value: number, capacity: number): number {
  return Math.max(0, Math.min(capacity, value));
}

/**
 * Serving a customer consumes stock. Before this existed the only write to
 * `stock` raised it, so the shelves could never run down and the whole trip
 * to Pak Darto's wholesaler was narrative decoration.
 *
 * Deliberately never blocks: the sale still completes and the story step
 * still advances, only the takings shrink. The grosir challenge restocks and
 * is repeatable at will, so no state of the shelves can strand a player.
 */
export function applyCashierSale(
  stock: ShelfStock,
  draw: ShelfStock = SALE_DRAW,
  capacity = DEFAULT_CAPACITY
): SaleOutcome {
  const emptyShelves = SHELF_KEYS.filter((key) => stock[key] <= 0);

  const next: ShelfStock = {
    alatTulis: clampShelf(stock.alatTulis - draw.alatTulis, capacity),
    snack: clampShelf(stock.snack - draw.snack, capacity),
    atribut: clampShelf(stock.atribut - draw.atribut, capacity),
  };

  return {
    stock: next,
    emptyShelves,
    earningsFactor:
      (SHELF_KEYS.length - emptyShelves.length) / SHELF_KEYS.length,
  };
}

/** Takings for a sale, rounded to whole rupiah. */
export function saleEarnings(fullAmount: number, factor: number): number {
  return Math.round(fullAmount * factor);
}

export function lowShelves(
  stock: ShelfStock,
  capacity = DEFAULT_CAPACITY
): ShelfKey[] {
  const mark = capacity * LOW_SHELF_SHARE;
  return SHELF_KEYS.filter((key) => stock[key] <= mark);
}

export function averageStock(stock: ShelfStock): number {
  return (stock.alatTulis + stock.snack + stock.atribut) / SHELF_KEYS.length;
}

/** How full the shelves are, 0..100, so a bigger shop is not read as fuller. */
export function stockPercent(
  stock: ShelfStock,
  capacity = DEFAULT_CAPACITY
): number {
  return (averageStock(stock) / capacity) * 100;
}

/** Restocking a shelf, respecting the capacity the player has bought. */
export function restockShelves(
  stock: ShelfStock,
  topUp: number,
  capacity = DEFAULT_CAPACITY
): ShelfStock {
  const floorShare = { alatTulis: 0.85, snack: 0.8, atribut: 0.75 };
  return {
    alatTulis: clampShelf(
      Math.max(capacity * floorShare.alatTulis, stock.alatTulis + topUp),
      capacity
    ),
    snack: clampShelf(
      Math.max(capacity * floorShare.snack, stock.snack + topUp),
      capacity
    ),
    atribut: clampShelf(
      Math.max(capacity * floorShare.atribut, stock.atribut + topUp),
      capacity
    ),
  };
}

/** Where a satisfaction score stops helping and starts hurting. */
export const NEUTRAL_SATISFACTION = 3;
const SATISFACTION_SWING = 0.075;

/**
 * How the co-op's reputation moves the takings, 0.85x at one star through
 * 1.0x at three to 1.15x at five.
 *
 * Satisfaction used to drive one NPC's expression and the queue mood and
 * nothing else: a number dressed as a statistic. Routing it through the
 * till gives it the same teeth the shelves have, because cash is half the
 * ending grade.
 */
export function satisfactionMultiplier(satisfaction: number): number {
  const clamped = Math.max(1, Math.min(5, satisfaction));
  return 1 + (clamped - NEUTRAL_SATISFACTION) * SATISFACTION_SWING;
}
