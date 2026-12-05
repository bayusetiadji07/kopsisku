import { describe, expect, it } from 'vitest';
import {
  NOTICE_RADIUS,
  facingToward,
  noticesPlayer,
  shuffledOrder,
} from '../src/utils/npcBehaviour';

describe('facingToward', () => {
  it('picks the dominant axis', () => {
    expect(facingToward(0, 0, 50, 5)).toBe('right');
    expect(facingToward(0, 0, -50, 5)).toBe('left');
    expect(facingToward(0, 0, 5, -50)).toBe('up');
    expect(facingToward(0, 0, 5, 50)).toBe('down');
  });

  it('prefers vertical when the two are equal, never undefined', () => {
    expect(facingToward(0, 0, 10, 10)).toBe('down');
    expect(facingToward(0, 0, 0, 0)).toBe('down');
  });
});

describe('noticesPlayer', () => {
  it('notices inside the radius and not beyond it', () => {
    expect(noticesPlayer(0)).toBe(true);
    expect(noticesPlayer(NOTICE_RADIUS)).toBe(true);
    expect(noticesPlayer(NOTICE_RADIUS + 0.1)).toBe(false);
  });
});

describe('shuffledOrder', () => {
  it('returns every position exactly once', () => {
    expect(new Set(shuffledOrder(4, 7))).toEqual(new Set([0, 1, 2, 3]));
    expect(shuffledOrder(4, 7)).toHaveLength(4);
  });

  it('is deterministic for a seed', () => {
    expect(shuffledOrder(4, 99)).toEqual(shuffledOrder(4, 99));
  });

  it('does actually vary between seeds', () => {
    const orders = new Set(
      Array.from({ length: 24 }, (_, s) => shuffledOrder(4, s + 1).join(','))
    );
    expect(orders.size).toBeGreaterThan(1);
  });

  it('copes with the edges', () => {
    expect(shuffledOrder(0, 5)).toEqual([]);
    expect(shuffledOrder(1, 5)).toEqual([0]);
    expect(new Set(shuffledOrder(4, 0))).toEqual(new Set([0, 1, 2, 3]));
  });
});
