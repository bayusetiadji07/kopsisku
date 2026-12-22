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
  NpcSpawn,
  Side,
  TILE_SIZE,
  WorldMap,
  getWorldMap,
  toInteractable,
} from './mapData';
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
  paused: boolean;
  queueTimerEnabled: boolean;
  cashierFeedbackSeq: number;
  cashierFeedbackType: 'correct' | 'wrong' | null;
  deliveryAnimSeq: number;
  coinBurstSeq: number;
  /** Bumped to put the player at playerX/Y without a change of map. */
  warpSeq: number;
}

/** What the world tells the React side. */
export interface WorldCallbacks {
  onNearestChange: (info: InteractableInfo | null) => void;
  onInteract: (id: InteractableType) => void;
  onPlayerMove: (x: number, y: number) => void;
  onDeliveryAnimPlayed: () => void;
  /** A customer ran out of patience and left the counter unserved. */
  onCustomerWalkout: () => void;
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

export const WALK_SPEED = 150;
export const RUN_SPEED = 245;
const REACH = 72;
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
  nearest: InteractableInfo | null = null;
  readonly events: WorldEvent[] = [];

  private readonly cb: WorldCallbacks;
  private move = { x: 0, y: 0, run: false };
  private tapPath: Point[] = [];
  private tapInteract: InteractableType | null = null;
  private tapStuck = 0;
  private stations: InteractableInfo[] = [];
  private portalCooldown = 1;
  private reportTimer = 0;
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
    this.solids = collectSolids(this.map);
    this.grid = new NavGrid(this.map, this.solids);
    this.stations = this.map.stations.map((s) => toInteractable(this.map, s));
    // An older save may stand where a wall or a shelf now is.
    const spot = this.grid.nearestFree(x, y) ?? {
      x: this.map.spawn.x * TILE_SIZE,
      y: this.map.spawn.y * TILE_SIZE,
    };
    this.player.x = spot.x;
    this.player.y = spot.y;
    this.player.speed = 0;
    let queue = 0;
    this.npcs = this.map.npcs.map((spawn) => ({
      spawn,
      x: spawn.x * TILE_SIZE,
      y: spawn.y * TILE_SIZE,
      heading: FACING[spawn.facing ?? 's'],
      speed: 0,
      patrolIndex: 0,
      waitTimer: 0.4 + Math.random() * 1.4,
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

  sync(next: WorldBridge) {
    const prev = this.bridge;
    this.bridge = { ...next };
    if (next.paused) this.stopTap();

    if (next.mapId !== prev.mapId) {
      this.loadMap(next.mapId, next.playerX, next.playerY);
    } else if (next.timePhase !== prev.timePhase && next.timePhase === 'ISTIRAHAT') {
      this.reshuffleQueue();
    }
    this.setAbsent();
    if (next.mapId === prev.mapId && next.warpSeq !== prev.warpSeq) {
      const spot = this.grid.nearestFree(next.playerX, next.playerY);
      if (spot) Object.assign(this.player, spot, { speed: 0 });
      this.stopTap();
      this.events.push({ type: 'warp' });
    }
    if (next.cashierFeedbackSeq !== prev.cashierFeedbackSeq && next.cashierFeedbackType) {
      this.cashierFeedback(next.cashierFeedbackType);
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
    const dark = this.bridge.timePhase === 'SUBUH' || this.bridge.timePhase === 'MALAM';
    for (const n of this.npcs) n.absent = dark && Boolean(n.spawn.daytimeOnly);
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
    let hit: InteractableInfo | null = null;
    let best = 44;
    for (const s of this.livingStations()) {
      const npc = this.npcFor(s.id);
      const d = Math.min(
        Math.hypot(s.x - x, s.y - y),
        npc ? Math.hypot(npc.x - x, npc.y - y) : Infinity
      );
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
      this.cb.onInteract(hit.id);
      return;
    }
    const goal = hit ?? { x, y };
    const path = this.grid.findPath(this.player, goal);
    if (!path) return;
    this.tapPath = path;
    this.tapGoal = path[path.length - 1];
    this.tapInteract = hit?.id ?? null;
    this.tapStuck = 0;
  }

  /** The action key or button. */
  interact() {
    if (this.bridge.paused || !this.nearest) return;
    this.cb.onInteract(this.nearest.id);
  }

  private npcFor(id: InteractableType): SimNpc | undefined {
    return this.npcs.find((n) => n.spawn.interactId === id);
  }

  /** People move, so a person's station is wherever they stand now. */
  private livingStations(): InteractableInfo[] {
    return this.stations.map((s) => {
      const npc = this.npcFor(s.id);
      return npc?.spawn.patrol ? { ...s, x: npc.x, y: npc.y } : s;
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
    if (!paused) this.updateNearest();

    this.reportTimer += dt;
    if (this.reportTimer >= 1) {
      this.reportTimer = 0;
      this.cb.onPlayerMove(Math.round(this.player.x), Math.round(this.player.y));
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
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
        const id = target.id;
        this.stopTap();
        p.speed = 0;
        this.cb.onInteract(id);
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
    const speed = run ? RUN_SPEED : WALK_SPEED;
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
    const { patrol } = npc.spawn;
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
    let best: InteractableInfo | null = null;
    let bestDist = REACH;
    for (const s of this.livingStations()) {
      const d = Math.hypot(s.x - this.player.x, s.y - this.player.y);
      if (this.isPortal(s.id) && d < 26 && this.portalCooldown <= 0) {
        this.portalCooldown = 1.5;
        this.stopTap();
        this.cb.onInteract(s.id);
        return;
      }
      if (d < bestDist && this.canReach(s)) {
        bestDist = d;
        best = s;
      }
    }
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
