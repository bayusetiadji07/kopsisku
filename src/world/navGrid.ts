import { TILE_SIZE, WorldMap } from './mapData';
import { BODY_RADIUS, Solid, segmentEnters } from './collision';

export interface Point {
  x: number;
  y: number;
}

const CELL = TILE_SIZE / 2;

/**
 * A walkability grid at half-tile resolution, with A* over it.
 *
 * In the 2D game pupils walked to the counter in a straight line, through the
 * walls, and tapping past a building left the player pressed against it. In 3D
 * both would look broken, so everyone now finds a way round.
 */
export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  private readonly blocked: Uint8Array;
  private readonly solids: Solid[];

  constructor(map: WorldMap, solids: Solid[]) {
    this.cols = Math.ceil((map.cols * TILE_SIZE) / CELL);
    this.rows = Math.ceil((map.rows * TILE_SIZE) / CELL);
    this.blocked = new Uint8Array(this.cols * this.rows);
    this.solids = solids;
    const r = BODY_RADIUS + 1;
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const x = (cx + 0.5) * CELL;
        const y = (cy + 0.5) * CELL;
        const edge =
          x < r || y < r || x > map.cols * TILE_SIZE - r || y > map.rows * TILE_SIZE - r;
        if (edge || solids.some((s) => circleHits(x, y, r, s))) {
          this.blocked[cy * this.cols + cx] = 1;
        }
      }
    }
  }

  private index(x: number, y: number): number {
    const cx = Math.max(0, Math.min(this.cols - 1, Math.floor(x / CELL)));
    const cy = Math.max(0, Math.min(this.rows - 1, Math.floor(y / CELL)));
    return cy * this.cols + cx;
  }

  private centre(i: number): Point {
    return {
      x: ((i % this.cols) + 0.5) * CELL,
      y: (Math.floor(i / this.cols) + 0.5) * CELL,
    };
  }

  isFree(x: number, y: number): boolean {
    return this.blocked[this.index(x, y)] === 0;
  }

  /** The closest free spot, spiralling outwards. */
  nearestFree(x: number, y: number, maxCells = 24): Point | null {
    if (this.isFree(x, y)) return { x, y };
    const i0 = this.index(x, y);
    const cx = i0 % this.cols;
    const cy = Math.floor(i0 / this.cols);
    for (let ring = 1; ring <= maxCells; ring++) {
      let best: Point | null = null;
      let bestD = Infinity;
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
          const i = ny * this.cols + nx;
          if (this.blocked[i]) continue;
          const p = this.centre(i);
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  private clear(a: Point, b: Point): boolean {
    return !this.solids.some(
      (s) => segmentEnters(a.x, a.y, b.x, b.y, s, BODY_RADIUS) !== null
    );
  }

  /** Waypoints from `from` to `to`, or null when there is no way there. */
  findPath(from: Point, to: Point): Point[] | null {
    const start = this.nearestFree(from.x, from.y);
    const goal = this.nearestFree(to.x, to.y);
    if (!start || !goal) return null;
    if (this.clear(from, goal)) return [goal];

    const s = this.index(start.x, start.y);
    const g = this.index(goal.x, goal.y);
    const n = this.cols * this.rows;
    const cost = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const done = new Uint8Array(n);
    const gx = g % this.cols;
    const gy = Math.floor(g / this.cols);
    const h = (i: number) => {
      const dx = Math.abs((i % this.cols) - gx);
      const dy = Math.abs(Math.floor(i / this.cols) - gy);
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
    };
    const heap: [number, number][] = [];
    const push = (f: number, i: number) => {
      heap.push([f, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = (): number => {
      const top = heap[0][1];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };

    cost[s] = 0;
    push(h(s), s);
    while (heap.length) {
      const i = pop();
      if (i === g) break;
      if (done[i]) continue;
      done[i] = 1;
      const cx = i % this.cols;
      const cy = Math.floor(i / this.cols);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
          const j = ny * this.cols + nx;
          if (this.blocked[j] || done[j]) continue;
          // never squeeze diagonally past a corner
          if (dx && dy && (this.blocked[cy * this.cols + nx] || this.blocked[ny * this.cols + cx])) continue;
          const c = cost[i] + (dx && dy ? 1.414 : 1);
          if (c < cost[j]) {
            cost[j] = c;
            came[j] = i;
            push(c + h(j), j);
          }
        }
      }
    }
    if (s !== g && came[g] < 0) return null;

    const cells: Point[] = [];
    for (let i = g; i !== -1; i = came[i]) cells.push(this.centre(i));
    cells.reverse();
    cells[cells.length - 1] = goal;

    // Pull the string tight: skip every waypoint that can be seen past. It is
    // held where the walker really stands, who may be hard up against a wall
    // and has to step back to the nearest free cell first.
    const path: Point[] = [];
    let at: Point = from;
    let k = -1;
    while (k < cells.length - 1) {
      let far = k + 1;
      for (let m = cells.length - 1; m > k + 1; m--) {
        if (this.clear(at, cells[m])) {
          far = m;
          break;
        }
      }
      path.push(cells[far]);
      at = cells[far];
      k = far;
    }
    return path.length ? path : [goal];
  }
}

function circleHits(x: number, y: number, r: number, s: Solid): boolean {
  const nx = Math.max(s.x0, Math.min(x, s.x1));
  const ny = Math.max(s.y0, Math.min(y, s.y1));
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}
