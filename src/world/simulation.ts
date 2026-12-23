import {
  InteractableInfo,
  InteractableType,
  MapId,
  PlayerGender,
  ResolvedDevice,
  ShelfStock,
  TimePhase,
  UniformId,
} from '../types/game';
import { noticesPlayer, shuffledOrder } from '../utils/npcBehaviour';
import {
  SERVED_COOLDOWN,
  WALKOUT_COOLDOWN,
  hasGivenUp,
  positionsAfterLeaving,
} from '../utils/queue';
import {
  BODY_RADIUS,
  Solid,
  collectSolids,
  resolveCircle,
  wallBetween,
} from './collision';
import {
  Fittings,
  NpcSpawn,
  Side,
  TILE_SIZE,
  WorldMap,
  getWorldMap,
  toInteractable,
  roofOver,
} from './mapData';
import { Weather, isRain } from '../utils/weather';
import { makeCrowd, nextSpot, shelterSpot } from './crowd';
import { GERAK, Gerak, GerakId, gerakUntuk } from './gerak';
import { NavGrid, Point } from './navGrid';

/** What the React side tells the world. */
export interface WorldBridge {
  mapId: MapId;
  playerX: number;
  playerY: number;
  uniform: UniformId;
  gender: PlayerGender;
  displayDevice: ResolvedDevice;
  playerName: string;
  timePhase: TimePhase;
  /** Seeds the per-break queue shuffle, so one day replays the same. */
  day: number;
  stock: ShelfStock;
  shelfCapacity: number;
  satisfaction: number;
  activeTargetId: InteractableType | null;
  activeTargetMap: MapId | null;
  /** People with a favour to ask. */
  askers?: InteractableType[];
  /** People whose own story is ready to go on. */
  tellers?: InteractableType[];
  paused: boolean;
  queueTimerEnabled: boolean;
  cashierFeedbackSeq: number;
  cashierFeedbackType: 'correct' | 'wrong' | null;
  deliveryAnimSeq: number;
  coinBurstSeq: number;
  /** Bumped to put the player at playerX/Y without a change of map. */
  warpSeq: number;
  /** Worn out: no running, and slower on the feet. */
  tired: boolean;
  weather: Weather;
  /** Owns an umbrella, and so carries it when it rains. */
  umbrella: boolean;
  fittings: Fittings;
  /** Something for the player to be seen doing; a new seq starts it. */
  gerak?: { seq: number; id: GerakId } | null;
}

/** What the world tells the React side. */
export interface WorldCallbacks {
  onNearestChange: (info: InteractableInfo | null) => void;
  /** `who` comes along when it is someone from the random crowd. */
  onInteract: (id: InteractableType, who?: NpcSpawn) => void;
  /** `effort` is seconds on the move since last time; a run counts for more. */
  onPlayerMove: (x: number, y: number, effort: number) => void;
  onDeliveryAnimPlayed: () => void;
  /** A customer ran out of patience and left the counter unserved. */
  onCustomerWalkout: () => void;
  /** The movement the bridge asked for has been seen; its effect may follow. */
  onGerakSeen?: (seq: number) => void;
}

/** One-shot moments for the renderer to act out. */
export type WorldEvent =
  | { type: 'map' }
  | { type: 'warp' }
  | { type: 'step' }
  | { type: 'coins' }
  | { type: 'served'; x: number; y: number }
  | { type: 'wrong'; x: number; y: number }
  | { type: 'walkout'; x: number; y: number }
  | { type: 'delivery' };

export type QueueMood = 'happy' | 'waiting' | 'impatient';

export interface Walker {
  x: number;
  y: number;
  /** Radians; 0 faces south (+y), growing towards east (+x). */
  heading: number;
  /** Pixels per second right now, for the walk cycle. */
  speed: number;
}

export interface SimNpc extends Walker {
  spawn: NpcSpawn;
  patrolIndex: number;
  waitTimer: number;
  queueIndex: number; // -1 if never queueing
  atCounter: boolean;
  queueWaitSeconds: number;
  mood: QueueMood | null;
  /** Seconds before this customer will shop again, served or fed up. */
  awayTimer: number;
  path: Point[];
  goal: Point | null;
  /** At home for the night: not drawn, and not in anyone's way. */
  absent: boolean;
}

/** The player busy with something, from walking up to it to getting up again. */
export interface Act {
  gerak: Gerak;
  phase: 'datang' | 'lakukan' | 'bangun';
  /** 0 on their feet at `stand`, 1 settled at `spot`. */
  k: number;
  /** Seconds since they began to settle. */
  t: number;
  /** Seconds left once it has been seen. */
  left: number;
  spot: Point;
  /** Free floor to step back to, and the place a save remembers. */
  stand: Point;
  heading: number;
  path: Point[];
  seen: (() => void) | null;
  /** The stick has been let go since, so pushing it means getting up. */
  still: boolean;
}

/** Further than this and they act where they stand rather than hike over. */
const NEARBY = 6 * TILE_SIZE;
const SETTLE = 0.4;
const RISE = 0.3;

export const WALK_SPEED = 150;
export const RUN_SPEED = 245;
const REACH = 72;
const TIRED_PACE = 0.72;
const WALK_EFFORT = 0.12;
const FACING: Record<Side, number> = {
  s: 0,
  e: Math.PI / 2,
  n: Math.PI,
  w: -Math.PI / 2,
};

export function turnToward(from: number, to: number, maxStep: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + Math.max(-maxStep, Math.min(maxStep, d));
}

/** How close passers-by come to anyone else, in pixels. */
const ELBOW_ROOM = 24;

/**
 * The world as rules: who is where, who is queueing, what is in reach.
 *
 * It knows nothing about three.js, so tests can play it in Node at any speed.
 * The 2D game kept these rules inside the Phaser scene, where nothing could
 * check them without someone sitting down to play.
 */
export class WorldSim {
  bridge: WorldBridge;
  map!: WorldMap;
  solids: Solid[] = [];
  grid!: NavGrid;
  npcs: SimNpc[] = [];
  player: Walker = { x: 0, y: 0, heading: Math.PI, speed: 0 };
  tapGoal: Point | null = null;
  act: Act | null = null;
  nearest: InteractableInfo | null = null;
  readonly events: WorldEvent[] = [];

  private readonly cb: WorldCallbacks;
  private move = { x: 0, y: 0, run: false };
  private tapPath: Point[] = [];
  private tapInteract: InteractableType | null = null;
  private tapStuck = 0;
  /** Tapped while seated: where to go once on their feet. */
  private tapNext: Point | null = null;
  private stations: InteractableInfo[] = [];
  private portalCooldown = 1;
  private reportTimer = 0;
  private effort = 0;
  private stepTimer = 0;
  private queueCap = 2;
  private queueGrow = 0;
  private lastNearestKey = '';
  private playedDeliverySeq: number;

  constructor(bridge: WorldBridge, callbacks: WorldCallbacks) {
    this.bridge = { ...bridge };
    this.cb = callbacks;
    this.playedDeliverySeq = bridge.deliveryAnimSeq;
    this.loadMap(bridge.mapId, bridge.playerX, bridge.playerY);
  }

  private loadMap(id: MapId, x: number, y: number) {
    this.map = getWorldMap(id);
    this.layOut();
    this.stations = this.map.stations.map((s) => toInteractable(this.map, s));
    // An older save may stand where a wall or a shelf now is.
    const spot = this.grid.nearestFree(x, y) ?? {
      x: this.map.spawn.x * TILE_SIZE,
      y: this.map.spawn.y * TILE_SIZE,
    };
    this.player.x = spot.x;
    this.player.y = spot.y;
    this.player.speed = 0;
    this.act = null;
    this.tapNext = null;
    let queue = 0;
    const few = this.bridge.displayDevice === 'mobile';
    const crowd =
      id === 'school'
        ? makeCrowd(this.bridge.timePhase, few ? { siswa: 7, warga: 4, ayam: 3, kucing: 1 } : { siswa: 12, warga: 7, ayam: 5, kucing: 2 })
        : [];
    for (const c of crowd) {
      if (!c.interactId) continue;
      this.stations.push({ id: c.interactId, label: c.name, actionLabel: `Sapa ${c.name}`, map: id, x: c.x * TILE_SIZE, y: c.y * TILE_SIZE });
    }
    this.npcs = [...this.map.npcs, ...crowd].map((spawn) => ({
      spawn,
      x: spawn.x * TILE_SIZE,
      y: spawn.y * TILE_SIZE,
      heading: FACING[spawn.facing ?? 's'],
      speed: 0,
      patrolIndex: 0,
      waitTimer: 0.4 + Math.random() * (spawn.roams ? 6 : 1.4),
      queueIndex: spawn.joinsBreakQueue ? queue++ : -1,
      atCounter: false,
      queueWaitSeconds: 0,
      mood: null,
      awayTimer: 0,
      path: [],
      goal: null,
      absent: false,
    }));
    this.setAbsent();
    this.queueCap = 2;
    this.queueGrow = 0;
    this.portalCooldown = 1;
    this.stopTap();
    this.nearest = null;
    this.lastNearestKey = '';
    this.cb.onNearestChange(null);
    if (this.bridge.timePhase === 'ISTIRAHAT') this.reshuffleQueue();
    this.events.push({ type: 'map' });
  }

  private layOut() {
    this.solids = collectSolids(this.map, this.bridge.fittings);
    this.grid = new NavGrid(this.map, this.solids);
  }

  private get rain() {
    return isRain(this.bridge.weather);
  }

  sync(next: WorldBridge) {
    const prev = this.bridge;
    this.bridge = { ...next };
    if (next.paused) this.stopTap();

    if (next.mapId !== prev.mapId || next.day !== prev.day) {
      // A new day also brings a new crowd
      this.loadMap(next.mapId, next.playerX, next.playerY);
    } else if (next.timePhase !== prev.timePhase && next.timePhase === 'ISTIRAHAT') {
      this.reshuffleQueue();
    }
    if (Object.entries(next.fittings).some(([k, v]) => prev.fittings[k as keyof Fittings] !== v)) {
      this.layOut();
      this.stopTap();
      const clear = this.grid.nearestFree(this.player.x, this.player.y);
      if (clear && !this.act && !this.grid.isFree(this.player.x, this.player.y)) Object.assign(this.player, clear);
      for (const n of this.npcs) Object.assign(n, { path: [], goal: null });
    }
    if (isRain(next.weather) !== isRain(prev.weather)) {
      // Everyone thinks again about where to be
      for (const n of this.npcs) if (n.spawn.roams) Object.assign(n, { path: [], goal: null, waitTimer: Math.random() * 1.5 });
    }
    this.setAbsent();
    if (next.mapId === prev.mapId && next.warpSeq !== prev.warpSeq) {
      const spot = this.grid.nearestFree(next.playerX, next.playerY);
      if (spot) Object.assign(this.player, spot, { speed: 0 });
      this.act = null;
      this.stopTap();
      this.events.push({ type: 'warp' });
    }
    if (next.cashierFeedbackSeq !== prev.cashierFeedbackSeq && next.cashierFeedbackType) {
      this.cashierFeedback(next.cashierFeedbackType);
    }
    const { gerak } = next;
    if (gerak && gerak.seq !== prev.gerak?.seq) {
      this.begin(gerak.id, this.nearest, () => this.cb.onGerakSeen?.(gerak.seq));
    }
    if (next.coinBurstSeq !== prev.coinBurstSeq) this.events.push({ type: 'coins' });
    // Boxes ordered at the wholesaler arrive once the player is back at school.
    if (next.mapId === 'school' && next.deliveryAnimSeq !== this.playedDeliverySeq) {
      this.playedDeliverySeq = next.deliveryAnimSeq;
      this.events.push({ type: 'delivery' });
      this.cb.onDeliveryAnimPlayed();
    }
  }

  private setAbsent() {
    const { timePhase } = this.bridge;
    const dark = timePhase === 'SUBUH' || timePhase === 'MALAM';
    for (const n of this.npcs) {
      const { roams } = n.spawn;
      if (!roams) {
        n.absent = dark && Boolean(n.spawn.daytimeOnly);
        continue;
      }
      const at = nextSpot(roams, timePhase, Math.random, this.rain);
      if (at && n.absent) Object.assign(n, this.around(at), { path: [], goal: null });
      n.absent = !at;
    }
  }

  /** A spot near `at`, so a crowd does not stack up on one tile. */
  private around(at: { x: number; y: number }): Point {
    const jitter = () => (Math.random() - 0.5) * TILE_SIZE * 1.4;
    const p = { x: at.x * TILE_SIZE, y: at.y * TILE_SIZE };
    const near = { x: p.x + jitter(), y: p.y + jitter() };
    return this.grid.isFree(near.x, near.y) && !wallBetween(p.x, p.y, near.x, near.y, this.solids) ? near : p;
  }

  private use(s: InteractableInfo) {
    const who = this.npcFor(s.id)?.spawn;
    const open = () => {
      if (who?.roams) this.cb.onInteract(s.id, who);
      else this.cb.onInteract(s.id);
    };
    const id = gerakUntuk(s.id);
    if (id) this.begin(id, s, open);
    else open();
  }

  /**
   * Act something out: go there, settle, and only then call `seen`, so a
   * worksheet never covers a player who has not even sat down yet.
   */
  private begin(id: GerakId, toward: Point | null, seen: () => void) {
    const gerak: Gerak = GERAK[id];
    const p = this.player;
    this.stopTap();
    const seat = gerak.di?.map === this.map.id ? { x: gerak.di.x * TILE_SIZE, y: gerak.di.y * TILE_SIZE } : null;
    const now = this.act;
    if (now && now.phase !== 'bangun' && (!seat || Math.hypot(now.spot.x - seat.x, now.spot.y - seat.y) < 1)) {
      // Already sitting there: only the hands change
      Object.assign(now, { gerak: seat ? gerak : { ...gerak, sikap: now.gerak.sikap, di: now.gerak.di }, t: Math.min(now.t, SETTLE), left: gerak.sisa, seen });
      return;
    }
    const from = now ? now.stand : { x: p.x, y: p.y };
    const path = seat && this.grid.findPath(from, seat);
    let far = 0;
    path?.reduce((a, b) => ((far += Math.hypot(b.x - a.x, b.y - a.y)), b), from);
    const go = Boolean(seat && path && far < NEARBY);
    this.act = {
      gerak: go || !gerak.di ? gerak : { ...gerak, sikap: 'berdiri', di: undefined },
      phase: 'datang',
      k: 0,
      t: 0,
      left: gerak.sisa,
      spot: go ? seat! : from,
      stand: go ? path![path!.length - 1] : from,
      heading: go ? gerak.di!.heading : toward && Math.hypot(toward.x - from.x, toward.y - from.y) > 4 ? Math.atan2(toward.x - from.x, toward.y - from.y) : p.heading,
      path: go ? path! : [],
      seen,
      still: false,
    };
  }

  /** Sitting for as long as they like. */
  private get resting() {
    return Boolean(this.act && !this.act.seen && this.act.phase === 'lakukan' && this.act.left === Infinity);
  }

  private updateAct(act: Act, dt: number) {
    const p = this.player;
    p.speed = 0;
    if (act.phase === 'datang') {
      if (this.bridge.paused) return;
      while (act.path.length && Math.hypot(act.path[0].x - p.x, act.path[0].y - p.y) < 3) act.path.shift();
      if (act.path.length) {
        const [next] = act.path;
        const dx = next.x - p.x;
        const dy = next.y - p.y;
        const d = Math.hypot(dx, dy);
        const step = Math.min(d, WALK_SPEED * 1.15 * dt);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
        p.speed = WALK_SPEED;
        p.heading = turnToward(p.heading, Math.atan2(dx, dy), dt * 14);
        this.stepTimer += dt;
        if (this.stepTimer > 0.34) {
          this.stepTimer = 0;
          this.events.push({ type: 'step' });
        }
        return;
      }
      act.stand = { x: p.x, y: p.y };
      if (!act.gerak.di) act.spot = act.stand;
      act.phase = 'lakukan';
    }
    if (act.phase === 'lakukan') {
      act.t += dt;
      act.k = Math.min(1, act.k + dt / SETTLE);
      p.heading = turnToward(p.heading, act.heading, dt * 13);
      if (!this.bridge.paused) {
        if (act.seen) {
          if (act.k === 1 && act.t >= SETTLE + act.gerak.tunggu) {
            const { seen } = act;
            act.seen = null;
            seen();
          }
        } else {
          act.left -= dt;
          const push = Math.hypot(this.move.x, this.move.y) > 0.12;
          act.still ||= !push;
          if (act.left <= 0 || (push && act.still)) act.phase = 'bangun';
        }
      }
    } else {
      act.k = Math.max(0, act.k - dt / RISE);
    }
    const k = act.k * act.k * (3 - 2 * act.k);
    p.x = act.stand.x + (act.spot.x - act.stand.x) * k;
    p.y = act.stand.y + (act.spot.y - act.stand.y) * k;
    if (act.phase === 'bangun' && act.k === 0) {
      this.act = null;
      const next = this.tapNext;
      this.tapNext = null;
      if (next) this.tapAt(next.x, next.y);
    }
  }

  /** Walking input in world axes, already turned to match the camera. */
  setMove(x: number, y: number, run = false) {
    this.move = { x, y, run };
  }

  private stopTap() {
    this.tapGoal = null;
    this.tapPath = [];
    this.tapInteract = null;
    this.tapStuck = 0;
  }

  /** Walk to a tapped point, and use whatever was tapped on arrival. */
  tapAt(x: number, y: number) {
    if (this.bridge.paused) return;
    if (this.act) {
      if (this.act.seen) return;
      this.act.phase = 'bangun';
      this.tapNext = { x, y };
      return;
    }
    let hit: InteractableInfo | null = null;
    let best = 44;
    for (const s of this.livingStations()) {
      const npc = this.npcFor(s.id);
      const d =
        Math.min(
          Math.hypot(s.x - x, s.y - y),
          npc ? Math.hypot(npc.x - x, npc.y - y) : Infinity
        ) + (npc?.spawn.roams ? 14 : 0); // a passer-by gives way to the counter behind
      if (d < best) {
        best = d;
        hit = s;
      }
    }
    const waiting = this.npcs.find(
      (n) => n.atCounter && Math.hypot(n.x - x, n.y - y) < 26
    );
    if (waiting) hit = this.stations.find((s) => s.id === 'obj_kasir') ?? hit;

    if (hit && this.canReach(hit)) {
      this.stopTap();
      this.use(hit);
      return;
    }
    const goal = hit ?? { x, y };
    const path = this.grid.findPath(this.player, goal);
    if (!path) return;
    this.tapPath = path;
    this.tapGoal = path[path.length - 1];
    this.tapInteract = hit?.id ?? null;
    this.tapStuck = 0;
    // Someone who has been waved at waits to be reached
    const waved = hit && this.npcFor(hit.id);
    if (waved && waved.spawn.roams) Object.assign(waved, { waitTimer: 9, path: [], goal: null });
  }

  /** The action key or button. */
  interact() {
    if (this.bridge.paused) return;
    if (this.act) {
      // Once settled, a second press skips the rest of the show
      if (this.act.seen) this.act.t = Math.max(this.act.t, SETTLE + this.act.gerak.tunggu);
      else if (this.resting) this.act.phase = 'bangun';
      return;
    }
    if (!this.nearest) return;
    this.use(this.nearest);
  }

  private npcFor(id: InteractableType): SimNpc | undefined {
    return this.npcs.find((n) => n.spawn.interactId === id);
  }

  /** People move, so a person's station is wherever they stand now. */
  private livingStations(): InteractableInfo[] {
    return this.stations.flatMap((s) => {
      const npc = this.npcFor(s.id);
      if (npc?.absent) return npc.spawn.roams ? [] : [s];
      return npc?.spawn.patrol || npc?.spawn.roams ? [{ ...s, x: npc.x, y: npc.y }] : [s];
    });
  }

  private canReach(s: InteractableInfo): boolean {
    return (
      Math.hypot(s.x - this.player.x, s.y - this.player.y) < REACH &&
      !wallBetween(this.player.x, this.player.y, s.x, s.y, this.solids)
    );
  }

  /** Where the quest marker belongs on this map, if anywhere. */
  questPoint(): Point | null {
    const { activeTargetId, activeTargetMap, mapId } = this.bridge;
    if (!activeTargetId) return null;
    const id =
      activeTargetMap && activeTargetMap !== mapId
        ? mapId === 'school'
          ? 'portal_to_wholesale'
          : 'portal_to_school'
        : activeTargetId;
    const npc = this.npcFor(id);
    if (npc) return { x: npc.x, y: npc.y };
    const s = this.stations.find((i) => i.id === id);
    return s ? { x: s.x, y: s.y } : null;
  }

  update(rawDt: number) {
    const dt = Math.min(rawDt, 0.05);
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    const { mapId, timePhase, queueTimerEnabled, paused } = this.bridge;

    if (mapId === 'school' && timePhase === 'ISTIRAHAT' && queueTimerEnabled && !paused) {
      this.queueGrow += dt;
      if (this.queueGrow >= 16) {
        this.queueGrow = 0;
        this.queueCap = Math.min(4, this.queueCap + 1);
      }
    }

    this.updatePlayer(dt);
    for (const npc of this.npcs) this.updateNpc(npc, dt);
    if (!paused) {
      this.keepApart(dt);
      this.updateNearest();
    }

    this.reportTimer += dt;
    if (this.reportTimer >= 1) {
      this.reportTimer = 0;
      const at = this.act?.stand ?? this.player;
      this.cb.onPlayerMove(Math.round(at.x), Math.round(at.y), this.effort);
      this.effort = 0;
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    if (this.act) {
      this.updateAct(this.act, dt);
      return;
    }
    if (this.bridge.paused) {
      p.speed = 0;
      return;
    }
    let { x: vx, y: vy } = this.move;
    let run = this.move.run;
    const manual = Math.hypot(vx, vy) > 0.12;
    if (manual) {
      this.stopTap();
    } else if (this.tapGoal) {
      const target = this.tapInteract
        ? this.livingStations().find((s) => s.id === this.tapInteract)
        : undefined;
      if (target && !this.isPortal(target.id) && this.canReach(target)) {
        this.stopTap();
        p.speed = 0;
        this.use(target);
        return;
      }
      while (
        this.tapPath.length &&
        Math.hypot(this.tapPath[0].x - p.x, this.tapPath[0].y - p.y) < 7
      ) {
        this.tapPath.shift();
      }
      if (!this.tapPath.length) {
        this.stopTap();
        p.speed = 0;
        return;
      }
      vx = this.tapPath[0].x - p.x;
      vy = this.tapPath[0].y - p.y;
      run = Math.hypot(this.tapGoal.x - p.x, this.tapGoal.y - p.y) > 260;
    }

    const len = Math.hypot(vx, vy);
    if (len < 0.12) {
      p.speed = 0;
      return;
    }
    const nx = vx / Math.max(1, len);
    const ny = vy / Math.max(1, len);
    if (this.bridge.tired) run = false;
    const speed = (run ? RUN_SPEED : WALK_SPEED) * (this.bridge.tired ? TIRED_PACE : 1);
    const spot = resolveCircle(
      p.x + nx * speed * dt,
      p.y + ny * speed * dt,
      BODY_RADIUS,
      this.solids,
      this.map.cols * TILE_SIZE,
      this.map.rows * TILE_SIZE
    );
    const moved = Math.hypot(spot.x - p.x, spot.y - p.y);
    p.x = spot.x;
    p.y = spot.y;
    p.speed = moved / dt;
    p.heading = turnToward(p.heading, Math.atan2(nx, ny), dt * 12);

    if (this.tapGoal) {
      this.tapStuck = moved < speed * dt * 0.1 ? this.tapStuck + dt : 0;
      if (this.tapStuck > 0.5) this.stopTap();
    }
    if (p.speed > 30) {
      this.effort += dt * (run ? 1 : WALK_EFFORT);
      this.stepTimer += dt * (run ? 1.5 : 1);
      if (this.stepTimer > 0.34) {
        this.stepTimer = 0;
        this.events.push({ type: 'step' });
      }
    }
  }

  private isPortal(id: InteractableType) {
    return id === 'portal_to_wholesale' || id === 'portal_to_school';
  }

  /** Follow a route to a point. True once there. */
  private walkTo(npc: SimNpc, goal: Point, speed: number, dt: number): boolean {
    if (!npc.goal || npc.goal.x !== goal.x || npc.goal.y !== goal.y) {
      npc.goal = { ...goal };
      npc.path = this.grid.findPath(npc, goal) ?? [];
      // The grid stops at the nearest free cell; finish on the exact spot.
      if (npc.path.length) npc.path[npc.path.length - 1] = { ...goal };
    }
    while (npc.path.length) {
      const [next] = npc.path;
      const dx = next.x - npc.x;
      const dy = next.y - npc.y;
      const d = Math.hypot(dx, dy);
      if (d > 3) {
        const step = Math.min(d, speed * dt);
        npc.x += (dx / d) * step;
        npc.y += (dy / d) * step;
        npc.speed = speed;
        npc.heading = turnToward(npc.heading, Math.atan2(dx, dy), dt * 9);
        return false;
      }
      npc.path.shift();
    }
    npc.speed = 0;
    return true;
  }

  private updateNpc(npc: SimNpc, dt: number) {
    npc.awayTimer = Math.max(0, npc.awayTimer - dt);
    npc.speed = 0;
    if (this.bridge.paused) return;

    const slot = this.map.queueSlots[npc.queueIndex];
    const wantsQueue =
      this.bridge.timePhase === 'ISTIRAHAT' &&
      npc.queueIndex >= 0 &&
      npc.queueIndex < this.queueCap &&
      npc.awayTimer <= 0 &&
      Boolean(slot);

    if (wantsQueue) {
      const goal = { x: slot.x * TILE_SIZE, y: slot.y * TILE_SIZE };
      const arrived = this.walkTo(npc, goal, 92, dt);
      npc.atCounter = arrived || (npc.atCounter && Math.hypot(npc.x - goal.x, npc.y - goal.y) < 60);
      if (!arrived) return;
      npc.heading = turnToward(npc.heading, Math.PI, dt * 8);
      if (this.bridge.queueTimerEnabled) {
        npc.queueWaitSeconds = Math.min(40, npc.queueWaitSeconds + dt);
      }
      if (hasGivenUp(npc.queueWaitSeconds)) {
        this.events.push({ type: 'walkout', x: npc.x, y: npc.y });
        this.leaveQueue(npc, WALKOUT_COOLDOWN);
        this.cb.onCustomerWalkout();
        return;
      }
      npc.mood = this.moodOf(npc);
      return;
    }

    npc.atCounter = false;
    npc.queueWaitSeconds = 0;
    npc.mood = null;

    const near = noticesPlayer(Math.hypot(this.player.x - npc.x, this.player.y - npc.y));
    const { patrol, roams } = npc.spawn;
    if (npc.absent) return;
    if (roams) {
      this.updateRoamer(npc, dt);
      return;
    }
    if (near && (!patrol || npc.waitTimer > 0)) {
      npc.heading = turnToward(
        npc.heading,
        Math.atan2(this.player.x - npc.x, this.player.y - npc.y),
        dt * 6
      );
    }
    if (!patrol) {
      if (!near) {
        npc.heading = turnToward(npc.heading, FACING[npc.spawn.facing ?? 's'], dt * 3);
      }
      return;
    }
    if (npc.waitTimer > 0) {
      // Noticing the player buys them a beat before they walk on.
      npc.waitTimer -= near ? dt * 0.35 : dt;
      return;
    }
    const wp = patrol[npc.patrolIndex];
    if (this.walkTo(npc, { x: wp.x * TILE_SIZE, y: wp.y * TILE_SIZE }, 62, dt)) {
      npc.patrolIndex = (npc.patrolIndex + 1) % patrol.length;
      npc.waitTimer = 1 + Math.random() * 2.5;
    }
  }

  /** Passers-by step around everybody else instead of standing inside them. */
  private keepApart(dt: number) {
    const bodies = [this.player, ...this.npcs.filter((n) => !n.absent)];
    for (const npc of this.npcs) {
      if (!npc.spawn.roams || npc.absent) continue;
      for (const other of bodies) {
        if (other === npc) continue;
        const dx = npc.x - other.x;
        const dy = npc.y - other.y;
        const d = Math.hypot(dx, dy);
        if (d >= ELBOW_ROOM) continue;
        // A little sideways as well, so two people meeting head-on can pass
        const angle = (d > 0.01 ? Math.atan2(dy, dx) : this.npcs.indexOf(npc)) + 0.6;
        const step = Math.min(ELBOW_ROOM - d, 80 * dt);
        const x = npc.x + Math.cos(angle) * step;
        const y = npc.y + Math.sin(angle) * step;
        if (this.grid.isFree(x, y)) Object.assign(npc, { x, y });
        // Nudged off the line, the next leg may now cut the corner of a wall
        const [next] = npc.path;
        if (next && npc.goal && wallBetween(npc.x, npc.y, next.x, next.y, this.solids)) {
          const { goal } = npc;
          npc.goal = null;
          this.walkTo(npc, goal, 0, 0);
        }
        // The place is taken: standing next to it is close enough
        if (npc.goal && Math.hypot(npc.goal.x - npc.x, npc.goal.y - npc.y) < TILE_SIZE * 1.5) {
          Object.assign(npc, { path: [], goal: null, waitTimer: Math.max(npc.waitTimer, 2 + Math.random() * 5) });
        }
      }
    }
  }

  /** Drift about, and stop for a chat when the player stands close. */
  private updateRoamer(npc: SimNpc, dt: number) {
    const kind = npc.spawn.roams!;
    const person = kind === 'siswa' || kind === 'warga';
    const d = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
    const wet = this.rain && kind === 'siswa' && !roofOver(this.map, npc.x, npc.y);
    if (person && !wet && d < 62 && this.player.speed < 40) {
      npc.heading = turnToward(npc.heading, Math.atan2(this.player.x - npc.x, this.player.y - npc.y), dt * 6);
      return;
    }
    if (npc.waitTimer > 0) {
      npc.waitTimer -= dt;
      return;
    }
    if (!npc.goal) {
      const at =
        this.rain && (kind === 'siswa' || kind === 'kucing')
          ? shelterSpot(npc.x / TILE_SIZE, npc.y / TILE_SIZE, Boolean(roofOver(this.map, npc.x, npc.y)))
          : nextSpot(kind, this.bridge.timePhase);
      if (!at) return;
      npc.path = [];
      const goal = this.around(at);
      this.walkTo(npc, goal, 0, 0);
      return;
    }
    if (this.walkTo(npc, npc.goal, person ? (this.rain && kind === 'siswa' ? 118 : 68) : 34, dt)) {
      npc.goal = null;
      npc.waitTimer = 2 + Math.random() * 7;
    }
  }

  private moodOf(npc: SimNpc): QueueMood {
    const { satisfaction } = this.bridge;
    if (satisfaction < 2.8 || npc.queueWaitSeconds >= 20) return 'impatient';
    if (satisfaction < 3.8 || npc.queueWaitSeconds >= 10) return 'waiting';
    return 'happy';
  }

  private reshuffleQueue() {
    const queuers = this.npcs.filter((n) => n.queueIndex >= 0);
    const order = shuffledOrder(queuers.length, this.bridge.day * 31 + 7);
    queuers.forEach((n, i) => {
      n.queueIndex = order[i];
      n.queueWaitSeconds = 0;
    });
  }

  /** The line steps forward and whoever left goes to the back. */
  private leaveQueue(npc: SimNpc, cooldown: number) {
    const next = positionsAfterLeaving(
      this.npcs.map((n) => n.queueIndex),
      npc.queueIndex
    );
    this.npcs.forEach((n, i) => {
      n.queueIndex = next[i];
    });
    npc.awayTimer = cooldown;
    npc.atCounter = false;
    npc.queueWaitSeconds = 0;
    npc.mood = null;
    npc.waitTimer = 0;
  }

  frontCustomer(): SimNpc | null {
    return (
      this.npcs
        .filter((n) => n.atCounter)
        .sort((a, b) => a.queueIndex - b.queueIndex)[0] ?? null
    );
  }

  private cashierFeedback(type: 'correct' | 'wrong') {
    if (this.bridge.mapId !== 'school') return;
    const front = this.frontCustomer();
    const till = this.stations.find((s) => s.id === 'obj_kasir');
    const at = front ?? till ?? this.player;
    if (type === 'wrong') {
      this.events.push({ type: 'wrong', x: at.x, y: at.y });
      for (const n of this.npcs) {
        if (n.atCounter) n.queueWaitSeconds = Math.max(n.queueWaitSeconds, 22);
      }
      return;
    }
    this.events.push({ type: 'served', x: at.x, y: at.y });
    if (front) this.leaveQueue(front, SERVED_COOLDOWN);
    for (const n of this.npcs) {
      if (n.atCounter) n.queueWaitSeconds = Math.max(0, n.queueWaitSeconds - 8);
    }
  }

  private updateNearest() {
    if (this.act) {
      if (this.resting && this.nearest && this.lastNearestKey !== 'berdiri') {
        this.lastNearestKey = 'berdiri';
        this.nearest = { ...this.nearest, actionLabel: 'Berdiri' };
        this.cb.onNearestChange(this.nearest);
      }
      return;
    }
    let best: InteractableInfo | null = null;
    let bestDist = REACH;
    // A passer-by never takes the prompt away from a counter or a shelf
    let passer: InteractableInfo | null = null;
    let passerDist = 52;
    for (const s of this.livingStations()) {
      const d = Math.hypot(s.x - this.player.x, s.y - this.player.y);
      if (this.isPortal(s.id) && d < 26 && this.portalCooldown <= 0) {
        this.portalCooldown = 1.5;
        this.stopTap();
        this.cb.onInteract(s.id);
        return;
      }
      if (s.id.startsWith('acak_')) {
        if (d < passerDist && this.canReach(s)) {
          passerDist = d;
          passer = s;
        }
        continue;
      }
      if (d < bestDist && this.canReach(s)) {
        bestDist = d;
        best = s;
      }
    }
    best ??= passer;
    if (best?.id === 'obj_kasir') {
      const front = this.frontCustomer();
      if (front) {
        const label = { impatient: 'Tidak Sabar!', waiting: 'Menunggu', happy: 'Puas' }[
          front.mood ?? 'happy'
        ];
        best = { ...best, actionLabel: `Layani ${front.spawn.name} (${label})` };
      }
    }
    const key = best ? `${best.id}|${best.actionLabel}` : '';
    if (key !== this.lastNearestKey) {
      this.lastNearestKey = key;
      this.nearest = best;
      this.cb.onNearestChange(best);
    }
  }
}
