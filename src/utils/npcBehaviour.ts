export type Facing = 'down' | 'up' | 'left' | 'right';

/**
 * How close the player has to be for an NPC to look up and notice them.
 * Roughly two tiles, so it reads as "you walked up to me" rather than
 * "you are somewhere in the yard".
 */
export const NOTICE_RADIUS = 72;

/**
 * Which way to face to look at a point. Picks the dominant axis, which is
 * all four-direction sprites can express.
 */
export function facingToward(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): Facing {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export function noticesPlayer(distance: number): boolean {
  return distance <= NOTICE_RADIUS;
}

/**
 * A deterministic shuffle, so a seed reproduces an order. The queue uses it
 * to vary who is served first: positions were handed out in map order and
 * never changed, so Riko was first in every break of every playthrough.
 */
export function shuffledOrder(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
