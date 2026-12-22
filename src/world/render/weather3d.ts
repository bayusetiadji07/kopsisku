import * as THREE from 'three';
import type { Weather } from '../../utils/weather';
import { WorldMap } from '../mapData';
import { FINE } from './kit';

/** How grey the sky is, how hard it rains, and how wet the ground gets. */
export const SKY_LOOK: Record<Weather, { grey: number; rain: number; heat: number }> = {
  cerah: { grey: 0, rain: 0, heat: 0 },
  panas: { grey: 0, rain: 0, heat: 1 },
  berawan: { grey: 0.55, rain: 0, heat: 0 },
  gerimis: { grey: 0.72, rain: 0.35, heat: 0 },
  hujan: { grey: 1, rain: 1, heat: 0 },
};

const DROPS = FINE ? 900 : 420;
const SPLASHES = FINE ? 70 : 32;
const REACH = 13;
const TOP = 11;
const NOWHERE = -99;

/** Rain in a box round the player. It lands on roofs and never comes indoors. */
export class Rain {
  readonly group = new THREE.Group();
  /** 0..1, eased towards what the weather asks for. */
  amount = 0;
  private readonly at = new Float32Array(DROPS * 3);
  private readonly floor = new Float32Array(DROPS);
  private readonly lines: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private readonly rings: THREE.InstancedMesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly ringLife = new Float32Array(SPLASHES);
  private readonly ringAt = new Float32Array(SPLASHES * 2);
  private nextRing = 0;
  private room: object | undefined;
  private readonly m = new THREE.Matrix4();

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xdbe7f3, transparent: true, opacity: 0, depthWrite: false }));
    this.lines.frustumCulled = false;
    this.rings = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.7, 1, 14).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe6eef6, transparent: true, opacity: 0.45, depthWrite: false }),
      SPLASHES
    );
    this.rings.frustumCulled = false;
    this.group.add(this.lines, this.rings);
    this.group.visible = false;
    for (let i = 0; i < DROPS; i++) {
      this.at[i * 3] = (Math.random() - 0.5) * REACH * 2;
      this.at[i * 3 + 1] = Math.random() * TOP;
      this.at[i * 3 + 2] = (Math.random() - 0.5) * REACH * 2;
    }
  }

  private landing(i: number, map: WorldMap, room: { x0: number; z0: number } | undefined) {
    const x = this.at[i * 3];
    const z = this.at[i * 3 + 2];
    const b = map.buildings.find((r) => x > r.x - 0.6 && x < r.x + r.w + 0.6 && z > r.y - 0.6 && z < r.y + r.h + 0.6);
    this.floor[i] = !b ? 0.06 : room && b.x === room.x0 && b.y === room.z0 ? TOP + 1 : b.wallHeight + 0.6;
  }

  update(dt: number, target: number, cx: number, cz: number, map: WorldMap, room: { x0: number; z0: number } | undefined) {
    this.amount += (target - this.amount) * Math.min(1, dt * 0.8);
    this.group.visible = this.amount > 0.02;
    if (!this.group.visible) return;
    const moved = room !== this.room;
    this.room = room;
    const n = Math.round(DROPS * Math.min(1, 0.25 + this.amount * 0.75));
    const out = this.lines.geometry.attributes.position as THREE.BufferAttribute;
    const p = out.array as Float32Array;
    const fall = 9 + this.amount * 7;
    const long = 0.16 + this.amount * 0.34;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      let changed = moved;
      // The box follows the player, but each drop stays put over the ground
      for (const [axis, c] of [[0, cx], [2, cz]] as const) {
        const off = this.at[k + axis] - c;
        if (Math.abs(off) > REACH) {
          this.at[k + axis] -= Math.round(off / (REACH * 2)) * REACH * 2;
          changed = true;
        }
      }
      if (changed || !this.floor[i]) this.landing(i, map, room);
      this.at[k + 1] -= fall * dt * (0.85 + (i % 7) * 0.05);
      if (this.at[k + 1] < this.floor[i]) {
        if (this.floor[i] < 0.1 && i % 6 === 0) this.splash(this.at[k], this.at[k + 2]);
        this.at[k] = cx + (Math.random() - 0.5) * REACH * 2;
        this.at[k + 2] = cz + (Math.random() - 0.5) * REACH * 2;
        this.at[k + 1] = TOP - Math.random() * 1.5;
        this.landing(i, map, room);
      }
      const y = this.floor[i] > TOP ? NOWHERE : this.at[k + 1];
      p.set([this.at[k], y, this.at[k + 2], this.at[k] + long * 0.14, y + long, this.at[k + 2]], i * 6);
    }
    this.lines.geometry.setDrawRange(0, n * 2);
    out.needsUpdate = true;
    this.lines.material.opacity = 0.2 + this.amount * 0.32;
    for (let i = 0; i < SPLASHES; i++) {
      this.ringLife[i] = Math.max(0, this.ringLife[i] - dt * 3.2);
      const s = this.ringLife[i] ? 0.03 + (1 - this.ringLife[i]) * 0.13 : 0;
      this.m.makeScale(s, s, s).setPosition(this.ringAt[i * 2], 0.075, this.ringAt[i * 2 + 1]);
      this.rings.setMatrixAt(i, this.m);
    }
    this.rings.instanceMatrix.needsUpdate = true;
  }

  private splash(x: number, z: number) {
    const i = (this.nextRing = (this.nextRing + 1) % SPLASHES);
    this.ringLife[i] = 1;
    this.ringAt[i * 2] = x;
    this.ringAt[i * 2 + 1] = z;
  }
}
