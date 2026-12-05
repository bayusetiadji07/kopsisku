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

/** At or below this, the shelf is worth warning the player about. */
export const LOW_SHELF = 20;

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

function clampShelf(value: number): number {
  return Math.max(0, Math.min(100, value));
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
export function applyCashierSale(stock: ShelfStock): SaleOutcome {
  const emptyShelves = SHELF_KEYS.filter((key) => stock[key] <= 0);

  const next: ShelfStock = {
    alatTulis: clampShelf(stock.alatTulis - SALE_DRAW.alatTulis),
    snack: clampShelf(stock.snack - SALE_DRAW.snack),
    atribut: clampShelf(stock.atribut - SALE_DRAW.atribut),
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

export function lowShelves(stock: ShelfStock): ShelfKey[] {
  return SHELF_KEYS.filter((key) => stock[key] <= LOW_SHELF);
}

export function averageStock(stock: ShelfStock): number {
  return (stock.alatTulis + stock.snack + stock.atribut) / SHELF_KEYS.length;
}
