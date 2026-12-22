import { Fittings, NO_FITTINGS, PROP_SIZE, Prop, isFitted, TILE_SIZE, WorldMap } from './mapData';

/** An axis-aligned box in pixels. Height is in tiles, for the camera. */
export interface Solid {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  height: number;
  /** Blocks sight and speech, not only feet. */
  wall: boolean;
}

export const WALL_THICKNESS = 0.3;
export const BODY_RADIUS = 11;

export interface WallRun {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** The straight pieces of wall left over once the doorways are cut out. */
export function wallRuns(b: WorldMap['buildings'][number]): WallRun[] {
  const t = WALL_THICKNESS / 2;
  const runs: WallRun[] = [];
  const cut = (side: 'n' | 's' | 'e' | 'w', from: number, to: number) => {
    const doors = b.doors
      .filter((d) => d.side === side)
      .sort((p, q) => p.from - q.from);
    let at = from;
    const push = (a: number, z: number) => {
      if (z - a < 0.05) return;
      if (side === 'n') runs.push({ x1: a, y1: b.y + t, x2: z, y2: b.y + t });
      if (side === 's') runs.push({ x1: a, y1: b.y + b.h - t, x2: z, y2: b.y + b.h - t });
      if (side === 'w') runs.push({ x1: b.x + t, y1: a, x2: b.x + t, y2: z });
      if (side === 'e') runs.push({ x1: b.x + b.w - t, y1: a, x2: b.x + b.w - t, y2: z });
    };
    for (const d of doors) {
      push(at, d.from);
      at = d.to;
    }
    push(at, to);
  };
  cut('n', b.x, b.x + b.w);
  cut('s', b.x, b.x + b.w);
  cut('w', b.y, b.y + b.h);
  cut('e', b.y, b.y + b.h);
  return [...runs, ...(b.partitions ?? [])];
}

function runToSolid(r: WallRun, height: number, wall: boolean): Solid {
  const t = WALL_THICKNESS / 2;
  return {
    x0: (Math.min(r.x1, r.x2) - t) * TILE_SIZE,
    y0: (Math.min(r.y1, r.y2) - t) * TILE_SIZE,
    x1: (Math.max(r.x1, r.x2) + t) * TILE_SIZE,
    y1: (Math.max(r.y1, r.y2) + t) * TILE_SIZE,
    height,
    wall,
  };
}

export function propFootprint(p: Prop): { w: number; d: number; h: number } | null {
  const s = PROP_SIZE[p.kind];
  if (!s) return null;
  return p.turn === 1 || p.turn === 3 ? { w: s.d, d: s.w, h: s.h } : s;
}

export function collectSolids(map: WorldMap, fittings: Fittings = NO_FITTINGS): Solid[] {
  const out: Solid[] = [];
  for (const b of map.buildings) {
    if (b.closed) {
      out.push({
        x0: b.x * TILE_SIZE,
        y0: b.y * TILE_SIZE,
        x1: (b.x + b.w) * TILE_SIZE,
        y1: (b.y + b.h) * TILE_SIZE,
        height: b.wallHeight,
        wall: true,
      });
      continue;
    }
    for (const r of wallRuns(b)) {
      const inner = b.partitions?.includes(r);
      out.push(runToSolid(r, inner ? b.partitionHeight ?? b.wallHeight : b.wallHeight, true));
    }
  }
  for (const f of map.fences) out.push(runToSolid(f, f.height, false));
  for (const g of map.grounds) {
    if (g.kind !== 'water') continue;
    out.push({
      x0: g.x * TILE_SIZE,
      y0: g.y * TILE_SIZE,
      x1: (g.x + g.w) * TILE_SIZE,
      y1: (g.y + g.h) * TILE_SIZE,
      height: 0,
      wall: false,
    });
  }
  for (const p of map.props) {
    const f = isFitted(p, fittings) && propFootprint(p);
    if (!f) continue;
    out.push({
      x0: (p.x - f.w / 2) * TILE_SIZE,
      y0: (p.y - f.d / 2) * TILE_SIZE,
      x1: (p.x + f.w / 2) * TILE_SIZE,
      y1: (p.y + f.d / 2) * TILE_SIZE,
      height: f.h,
      wall: false,
    });
  }
  return out;
}

/** Push a circle out of every box it overlaps, and keep it on the map. */
export function resolveCircle(
  x: number,
  y: number,
  r: number,
  solids: Solid[],
  width: number,
  height: number
): { x: number; y: number } {
  let px = x;
  let py = y;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const s of solids) {
      const nx = Math.max(s.x0, Math.min(px, s.x1));
      const ny = Math.max(s.y0, Math.min(py, s.y1));
      const dx = px - nx;
      const dy = py - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      moved = true;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        px = nx + (dx / d) * r;
        py = ny + (dy / d) * r;
      } else {
        // centre inside the box: leave by the nearest face
        const exits = [px - s.x0, s.x1 - px, py - s.y0, s.y1 - py];
        const i = exits.indexOf(Math.min(...exits));
        if (i === 0) px = s.x0 - r;
        else if (i === 1) px = s.x1 + r;
        else if (i === 2) py = s.y0 - r;
        else py = s.y1 + r;
      }
    }
    if (!moved) break;
  }
  return {
    x: Math.max(r, Math.min(width - r, px)),
    y: Math.max(r, Math.min(height - r, py)),
  };
}

/** Where along a segment (0..1) it first enters the box, or null. */
export function segmentEnters(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  s: Solid,
  pad = 0
): number | null {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dy = by - ay;
  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return clip(-dx, ax - (s.x0 - pad)) &&
    clip(dx, s.x1 + pad - ax) &&
    clip(-dy, ay - (s.y0 - pad)) &&
    clip(dy, s.y1 + pad - ay)
    ? t0
    : null;
}

export function wallBetween(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  solids: Solid[]
): boolean {
  return solids.some((s) => s.wall && segmentEnters(ax, ay, bx, by, s) !== null);
}
