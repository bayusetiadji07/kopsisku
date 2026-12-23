import * as THREE from 'three';
import { UNIFORM_OPTIONS } from '../../data/storyData';
import { PlayerGender, UniformId } from '../../types/game';
import { Look } from '../crowd';
import { NpcSpawn } from '../mapData';
import { Laku } from '../gerak';
import type { Act } from '../simulation';
import { Pose, TEGAK, blend, pose } from './poses';
import { Batch, CONE, CYL, SPHERE, footShadow, rounded } from './kit';

const APRON = 0x1f4fa3;
const WHITE = 0xf8fafc;
const NAVY = 0x1e3a8a;
const BROLLIES = [0xdc2626, 0x2563eb, 0xf59e0b, 0x0f766e, 0xdb2777, 0x7c3aed];

const LOOKS: Record<string, Look> = {
  bu_rahma: { skin: 0xf1c29b, hair: 0x2c1e18, shirt: 0x9a6b4c, bottom: 0x6b4630, accent: 0xfde68a, hijab: 0xd97706, skirt: true, tall: 1.08 },
  sari: { skin: 0xf4c7a1, hair: 0x3b2314, shirt: WHITE, bottom: NAVY, accent: 0x10b981, glasses: true, skirt: true, apron: APRON },
  dimas: { skin: 0xe9b58e, hair: 0x1f2937, shirt: WHITE, bottom: NAVY, accent: 0xdc2626, tall: 1.04 },
  bu_tini: { skin: 0xe0a77c, hair: 0x2c1e18, shirt: 0xc2410c, bottom: 0x7c2d12, accent: 0xfef3c7, hijab: 0xfda4af, apron: 0xfff7ed, skirt: true, tall: 1.05 },
  pak_budi: { skin: 0xdca27a, hair: 0x9ca3af, shirt: 0x3b6ea5, bottom: 0x334155, accent: 0x1e293b, glasses: true, tall: 1.1 },
  bu_ijah: { skin: 0xd99b70, hair: 0x2c1e18, shirt: 0x15803d, bottom: 0x7f1d1d, accent: 0xfacc15, hijab: 0x5eead4, skirt: true, tall: 1.03 },
  bang_jali: { skin: 0xc98a5e, hair: 0x111827, shirt: 0xdc2626, bottom: 0x44403c, accent: 0xfde68a, apron: 0x166534, tall: 1.1 },
  pak_darto: { skin: 0xe2ab82, hair: 0x4b5563, shirt: 0x2563eb, bottom: 0x374151, accent: 0xfbbf24, peci: true, tall: 1.1 },
  siswa_1: { skin: 0xe6b18a, hair: 0x111827, shirt: WHITE, bottom: NAVY, accent: 0x3b82f6 },
  siswa_2: { skin: 0xf5caa6, hair: 0x451a03, shirt: WHITE, bottom: NAVY, accent: NAVY, hijab: WHITE, skirt: true },
  siswa_3: { skin: 0xdba077, hair: 0x1f2937, shirt: WHITE, bottom: NAVY, accent: 0x14b8a6 },
  siswa_4: { skin: 0xf2c19c, hair: 0x292524, shirt: WHITE, bottom: NAVY, accent: 0xef4444, skirt: true },
  siswa_5: { skin: 0xc88d62, hair: 0x0f172a, shirt: WHITE, bottom: NAVY, accent: NAVY },
  siswa_6: { skin: 0xf0bd95, hair: 0x3b2314, shirt: WHITE, bottom: NAVY, accent: NAVY, hijab: 0xbfdbfe, skirt: true },
  ibu: { skin: 0xf1c29b, hair: 0x2c1e18, shirt: 0xf9a8d4, bottom: 0x9d174d, accent: 0xfdf2f8, hijab: 0xfbcfe8, apron: 0xfef3c7, skirt: true, tall: 1.06 },
  pak_joko: { skin: 0xc98a5e, hair: 0x111827, shirt: 0xf97316, bottom: 0x1e3a8a, accent: 0xffffff, tall: 1.13 },
  pak_rt: { skin: 0xc68a60, hair: 0x6b7280, shirt: 0x7c2d12, bottom: 0x1f2937, accent: 0xfcd34d, peci: true, tall: 1.09 },
  bu_nila: { skin: 0xf0bd95, hair: 0x1c1917, shirt: 0x4338ca, bottom: 0x312e81, accent: 0xc7d2fe, glasses: true, skirt: true, tall: 1.07 },
  siswa_7: { skin: 0xd99b70, hair: 0x111827, shirt: 0xfacc15, bottom: 0x1e40af, accent: 0xffffff },
  siswa_8: { skin: 0xf2c19c, hair: 0x292524, shirt: 0xfacc15, bottom: 0x1e40af, accent: 0xffffff, hijab: 0x1e40af },
  warga_4: { skin: 0xe0a77c, hair: 0x1c1917, shirt: 0x0d9488, bottom: 0x44403c, accent: 0xccfbf1, skirt: true, tall: 1.05 },
  warga_1: { skin: 0xc68a60, hair: 0x6b7280, shirt: 0xa16207, bottom: 0x1f2937, accent: 0x422006, peci: true, tall: 1.1 },
  warga_2: { skin: 0xdba277, hair: 0x1c1917, shirt: 0xbe185d, bottom: 0x4c1d95, accent: 0xfbcfe8, hijab: 0xc4b5fd, skirt: true, tall: 1.05 },
  warga_3: { skin: 0xb67a50, hair: 0x0c0a09, shirt: 0x65a30d, bottom: 0x44403c, accent: 0x1a2e05, tall: 1.12 },
};

/** The painted title screen shows her in a hijab that matches the uniform. */
function playerLook(uniform: UniformId, gender: PlayerGender): Look {
  const u = UNIFORM_OPTIONS.find((o) => o.id === uniform) ?? UNIFORM_OPTIONS[0];
  const vest = uniform === 'osis-merah';
  return {
    skin: 0xf2c29b,
    hair: 0x3a2417,
    shirt: vest ? 0xb91c1c : u.shirtNum,
    bottom: u.bottomNum,
    accent: uniform === 'smp-biru' ? NAVY : u.accentNum,
    hijab: gender === 'female' ? (uniform === 'pramuka' ? 0x8b5e3c : 0xeeeafb) : undefined,
    skirt: gender === 'female',
    apron: APRON,
  };
}

/** What goes in the hand for each job, made the first time it is needed. */
const TOOLS: Partial<Record<Laku, { held: boolean; make: () => Batch }>> = {
  makan: { held: true, make: () => new Batch().add(CYL, 0xcbd5e1, 0, 0, 0.09, 0, [0.011, 0.2, 0.011], Math.PI / 2).add(SPHERE, 0xcbd5e1, 0, 0.005, 0.2, 0, [0.034, 0.012, 0.046]).add(SPHERE, 0xfefce8, 0, 0.022, 0.2, 0, [0.026, 0.018, 0.034]) },
  minum: { held: true, make: () => new Batch().add(CYL, 0x7dd3fc, 0, 0.05, 0.05, 0, [0.055, 0.15, 0.055]).add(CYL, 0xe0f2fe, 0, 0.128, 0.05, 0, [0.058, 0.014, 0.058]) },
  tulis: { held: true, make: () => new Batch().add(CYL, 0xf59e0b, 0, 0.05, 0.03, 0, [0.014, 0.19, 0.014], 0.4).add(CONE, 0x1f2937, 0, -0.05, -0.012, 0, [0.014, 0.04, 0.014], Math.PI + 0.4) },
  siram: { held: true, make: () => new Batch().add(CYL, 0x15803d, 0, -0.12, 0.06, 0, [0.13, 0.22, 0.13]).add(CYL, 0x166534, 0, -0.08, 0.27, 0, [0.022, 0.3, 0.022], 0.95).add(CYL, 0x4ade80, 0, 0.012, 0.4, 0, [0.055, 0.03, 0.055], 0.95).add(new THREE.TorusGeometry(0.09, 0.016, 6, 14, Math.PI), 0x166534, 0, -0.02, 0.06, Math.PI / 2) },
  telepon: { held: true, make: () => new Batch().add(rounded(0.11, 0.2, 0.025, 0.012), 0x111827, 0, 0.07, 0.04, 0, 1, -0.5).box(0x67e8f9, 0.09, 0.165, 0.006, 0, 0.076, 0.026).add(SPHERE, 0x111827, 0, 0, 0.04, 0, 0.012) },
  ambil: { held: true, make: () => new Batch().add(rounded(0.16, 0.2, 0.1, 0.02), 0xf59e0b, 0, 0.03, 0.1).box(0xfffbeb, 0.12, 0.07, 0.104, 0, 0.04, 0.1) },
  baca: { held: false, make: () => new Batch().add(rounded(0.21, 0.28, 0.025, 0.01), 0x2563eb, -0.1, 0.83, 0.43, 0.22, 1, -0.75).add(rounded(0.21, 0.28, 0.025, 0.01), 0x2563eb, 0.1, 0.83, 0.43, -0.22, 1, -0.75).add(rounded(0.19, 0.26, 0.02, 0.008), 0xfffbeb, -0.096, 0.844, 0.42, 0.22, 1, -0.75).add(rounded(0.19, 0.26, 0.02, 0.008), 0xfffbeb, 0.096, 0.844, 0.42, -0.22, 1, -0.75) },
  angkat: { held: false, make: () => new Batch().add(rounded(0.42, 0.34, 0.34, 0.03), 0xc68b4f, 0, 0.82, 0.42).box(0xf1e0bd, 0.08, 0.345, 0.345, 0, 0.82, 0.42) },
  // Tucked in: the blanket comes up to the chest and hides the shoes
  tidur: { held: false, make: () => new Batch().add(rounded(0.84, 0.94, 0.5, 0.2), 0x0f766e, 0, 0.3, 0).add(rounded(0.86, 0.12, 0.5, 0.055), 0xfcd34d, 0, 0.73, 0.012) },
  sapu: { held: false, make: () => new Batch().add(CYL, 0xb9793f, 0, 0.7, 0.42, 0, [0.018, 0.8, 0.018], -0.22).add(CONE, 0xd9a441, 0, 0.24, 0.52, 0, [0.16, 0.26, 0.08], -0.22) },
};

/** A figure about 1.55 tiles tall, with limbs that swing. Faces +z. */
export class Figure {
  readonly group = new THREE.Group();
  private readonly standing: number;
  /** Everything but the shadow, so a sleeper can be laid down. */
  private readonly rig = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly shadow: THREE.Object3D;
  /** Skirt and apron, gathered up when the lap folds. */
  private readonly hem = new THREE.Group();
  private readonly legs: THREE.Object3D[] = [];
  private readonly knees: THREE.Object3D[] = [];
  private readonly tools = new Map<Laku, THREE.Group>();
  private shown: Pose = TEGAK;
  private readonly arms: THREE.Object3D[] = [];
  private phase = Math.random() * 6;
  private cheer = 0;
  /** 0 standing, 1 striding: eased, so nobody snaps to a halt. */
  private gait = 0;
  private lean = 0;
  private umbrella: THREE.Group | null = null;
  private readonly brolly: number;

  /** `supple` gives knees; only the player needs them, and they cost draw calls. */
  constructor(look: Look, supple = false) {
    const tall = look.tall ?? 1;
    this.standing = 1.6 * tall;
    this.group.scale.setScalar(tall);
    this.shadow = footShadow(0.95);
    this.rig.add(this.body);
    this.group.add(this.rig, this.shadow);
    this.hem.position.y = 0.57;
    this.body.add(this.hem);
    this.brolly = BROLLIES[Math.floor(Math.random() * BROLLIES.length)];

    const limb = (parts: Batch, x: number, y: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, 0);
      pivot.add(parts.mesh());
      return pivot;
    };
    for (const side of [-1, 1]) {
      const shoe = (b: Batch, up: number) =>
        b.add(rounded(0.17, 0.1, 0.27, 0.05), 0x262626, 0, up - 0.39, 0.04).add(rounded(0.175, 0.035, 0.275, 0.015), 0xf5f5f4, 0, up - 0.43, 0.04);
      const shin = look.skirt ? look.skin : look.bottom;
      const leg = limb(
        supple
          ? new Batch()
              .add(CYL, look.bottom, 0, -0.09, 0, 0, [look.skirt ? 0.112 : 0.09, 0.2, look.skirt ? 0.1 : 0.09])
              .add(SPHERE, look.bottom, 0, -0.2, 0, 0, look.skirt ? 0.105 : 0.09)
          : shoe(new Batch().add(CYL, shin, 0, -0.19, 0, 0, [0.085, 0.38, 0.085]), 0),
        side * 0.12,
        0.45
      );
      if (supple) {
        const knee = limb(shoe(new Batch().add(CYL, shin, 0, -0.09, 0, 0, [0.08, 0.2, 0.08]), 0.2), 0, -0.2);
        this.knees.push(knee);
        leg.add(knee);
      }
      this.legs.push(leg);
      this.rig.add(leg);

      const arm = limb(
        new Batch()
          .add(CYL, look.shirt, side * 0.03, -0.1, 0, 0, [0.075, 0.22, 0.075], 0, side * 0.22)
          .add(CYL, look.hijab !== undefined ? look.shirt : look.skin, side * 0.075, -0.27, 0, 0, [0.058, 0.2, 0.058], 0, side * 0.16)
          .add(SPHERE, look.skin, side * 0.09, -0.38, 0, 0, 0.068),
        side * 0.24,
        0.93
      );
      this.arms.push(arm);
      this.body.add(arm);
    }

    const b = new Batch();
    const h = supple ? new Batch() : b;
    const low = supple ? 0.57 : 0;
    if (look.skirt) {
      h.add(new THREE.CylinderGeometry(0.22, 0.33, 0.42, 24), look.bottom, 0, 0.36 - low, 0);
      if (supple) b.add(rounded(0.42, 0.16, 0.3, 0.07), look.bottom, 0, 0.49, 0);
    } else {
      b.add(rounded(0.44, 0.2, 0.3, 0.09), look.bottom, 0, 0.47, 0);
    }
    b.add(rounded(0.5, 0.48, 0.34, 0.14), look.shirt, 0, 0.76, 0);
    if (look.apron !== undefined) {
      h.add(new THREE.CylinderGeometry(0.262, look.skirt ? 0.33 : 0.3, 0.3, 20, 1, false, -1.15, 2.3), look.apron, 0, 0.45 - low, 0.02);
      b.add(rounded(0.4, 0.34, 0.06, 0.03), look.apron, 0, 0.74, 0.16)
        .box(look.apron, 0.52, 0.05, 0.36, 0, 0.6, 0);
    }
    // A hijab falls over the straps and the tie, so leave them off under one
    if (look.hijab === undefined) {
      if (look.apron !== undefined) for (const x of [-0.14, 0.14]) b.box(0x7a4a26, 0.045, 0.2, 0.05, x, 0.93, 0.165);
      b.add(CONE, look.accent, 0, 0.88, 0.185, 0, [0.055, 0.2, 0.03], Math.PI);
    }

    // Head: large and round, in keeping with the painted mascots
    const hy = 1.24;
    b.add(CYL, look.skin, 0, 0.99, 0, 0, [0.08, 0.1, 0.08])
      .add(SPHERE, look.skin, 0, hy, 0, 0, [0.265, 0.27, 0.25]);
    for (const side of [-1, 1]) {
      b.add(SPHERE, 0x1c1411, side * 0.095, hy + 0.01, 0.222, 0, [0.034, 0.047, 0.022])
        .add(SPHERE, 0xffffff, side * 0.095 + 0.012, hy + 0.028, 0.243, 0, 0.011)
        .add(SPHERE, 0xe98b78, side * 0.155, hy - 0.065, 0.187, 0, [0.036, 0.022, 0.012])
        .add(rounded(0.075, 0.014, 0.02, 0.006), look.hijab ? 0x3b2314 : look.hair, side * 0.095, hy + 0.092, 0.23, 0, 1, 0, side * -0.12);
    }
    b.add(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), 0x9f3a2b, 0, hy - 0.072, 0.232, 0, 1, 0.15, Math.PI);

    if (look.hijab !== undefined) {
      const c = look.hijab;
      // A hood: a ball with a round window cut out in front. Its pole points
      // backwards, so the rim runs round the face and never crosses it.
      b.add(new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.7), c, 0, hy, -0.035, 0, [0.31, 0.3, 0.325], -Math.PI / 2 - 0.1)
        .add(new THREE.TorusGeometry(0.234, 0.022, 10, 40), c, 0, hy + 0.012, 0.13, 0, [1, 1.05, 1.5], -0.1)
        .add(SPHERE, c, 0, hy - 0.26, 0.05, 0, [0.215, 0.1, 0.175])
        .add(new THREE.CylinderGeometry(0.2, 0.31, 0.22, 18), c, 0, 0.97, 0)
        .add(SPHERE, c, 0, 0.9, 0.09, 0, [0.2, 0.15, 0.12]);
    } else {
      b.add(new THREE.SphereGeometry(1, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), look.hair, 0, hy + 0.035, -0.03, 0, [0.29, 0.29, 0.275], -0.32)
        .add(SPHERE, look.hair, 0, hy + 0.02, -0.085, 0, [0.272, 0.25, 0.205]);
      if (look.skirt) {
        // shoulder-length bob
        b.add(rounded(0.52, 0.36, 0.16, 0.08), look.hair, 0, hy - 0.1, -0.15)
          .add(SPHERE, look.accent, 0.2, hy + 0.17, 0.09, 0, 0.045);
      } else if (!look.peci) {
        for (let i = 0; i < 6; i++) {
          const a = -0.95 + i * 0.38;
          b.add(SPHERE, look.hair, Math.sin(a) * 0.2, hy + 0.205 + (i % 2) * 0.03, 0.1 + Math.cos(a) * 0.055, 0, 0.078);
        }
      }
      for (const side of [-1, 1]) b.add(SPHERE, look.skin, side * 0.262, hy - 0.01, 0, 0, [0.04, 0.058, 0.04]);
    }
    if (look.peci) b.add(CYL, 0x1c1917, 0, hy + 0.235, -0.02, 0, [0.245, 0.17, 0.225]);
    if (look.glasses) {
      for (const side of [-1, 1]) {
        b.add(new THREE.TorusGeometry(0.062, 0.01, 6, 16), 0x1f2937, side * 0.095, hy + 0.008, 0.25);
      }
      b.box(0x1f2937, 0.05, 0.012, 0.012, 0, hy + 0.015, 0.258);
    }
    this.body.add(b.mesh());
    if (h !== b && !h.empty) this.hem.add(h.mesh());
  }

  /** Clear height above the ground, umbrella included. */
  get height() {
    return this.standing + (this.umbrella?.visible ? 0.5 : 0);
  }

  setUmbrella(up: boolean) {
    if (up && !this.umbrella) {
      const c = this.brolly;
      const b = new Batch()
        .add(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), c, 0, 1.52, 0, 0, [0.6, 0.4, 0.6])
        .add(new THREE.ConeGeometry(0.579, 0.02, 24, 1, true), 0xf1f5f9, 0, 1.632, 0)
        .add(CYL, 0x475569, 0, 1.42, 0, 0, [0.014, 1.06, 0.014])
        .add(CONE, 0x475569, 0, 1.98, 0, 0, [0.02, 0.1, 0.02])
        .add(rounded(0.05, 0.13, 0.05, 0.02), 0x7a4a26, 0, 0.9, 0);
      this.umbrella = new THREE.Group();
      this.umbrella.add(b.mesh());
      this.umbrella.position.set(0.27, 0.12, 0.27);
      this.umbrella.rotation.set(-0.12, 0, 0.1);
      this.body.add(this.umbrella);
    }
    if (this.umbrella) this.umbrella.visible = up;
  }

  /** A little hop, for a customer who was served well. */
  celebrate() {
    this.cheer = 0.9;
  }

  private tool(laku: Laku | null) {
    for (const [k, g] of this.tools) g.visible = k === laku;
    const kind = laku && TOOLS[laku];
    if (!kind || this.tools.has(laku)) return;
    const g = new THREE.Group();
    g.add(kind.make().mesh());
    if (kind.held) {
      g.position.set(-0.09, -0.38, 0);
      this.arms[0].add(g);
    } else this.body.add(g);
    this.tools.set(laku, g);
  }

  animate(dt: number, speed: number, tapping = false, act: Act | null = null) {
    // stride length stays fixed, so feet do not slide at either pace
    this.phase += dt * (speed > 5 || this.gait > 0.2 ? 3 + Math.max(speed, 40) * 0.05 : 2);
    const ease = 1 - Math.exp(-dt * 11);
    this.gait += ((speed > 5 ? Math.min(0.85, 0.35 + speed / 420) : 0) - this.gait) * ease;
    this.lean += ((speed > 180 ? 0.12 : 0) - this.lean) * ease;
    const swing = this.gait;
    const s = Math.sin(this.phase);
    const walk: Pose = {
      ...TEGAK,
      paha: [s * swing, -s * swing],
      // The foot coming forward clears the ground
      lutut: [Math.max(0, -Math.cos(this.phase)) * swing * 0.9, Math.max(0, Math.cos(this.phase)) * swing * 0.9],
      lengan: [-s * swing * 0.8, s * swing * 0.8],
      condong: this.lean,
      // Weight shifts from foot to foot, and the shoulders turn against the hips
      putar: -s * swing * 0.12,
      miring: tapping ? Math.sin(this.phase * 5) * 0.05 : s * swing * 0.035,
    };
    const busy = act && act.phase !== 'datang' ? act : null;
    let k = 0;
    if (busy) {
      const { sikap, laku, di } = busy.gerak;
      const goal = pose(sikap, laku, di?.tinggi ?? 0, busy.t);
      // Changing hands from one job to the next takes a moment as well
      this.shown = busy.t < dt * 1.5 && busy.k < 0.3 ? goal : blend(this.shown, goal, 1 - Math.exp(-dt * 16));
      k = busy.k * busy.k * (3 - 2 * busy.k);
    }
    this.tool(busy && busy.k > 0.25 ? busy.gerak.laku : null);
    const p = k ? blend(walk, this.shown, k) : walk;
    for (const i of [0, 1] as const) {
      const out = i ? 1 : -1;
      this.legs[i].rotation.set(p.paha[i], 0, out * p.buka);
      if (this.knees[i]) this.knees[i].rotation.x = p.lutut[i];
      this.arms[i].rotation.set(p.lengan[i], 0, -out * p.rapat[i]);
    }
    this.rig.position.y = p.naik;
    this.rig.rotation.x = p.rebah;
    this.shadow.visible = p.rebah > -0.5;
    // Lying down, a skirt falls flat as well
    this.hem.scale.set(1, 1 - p.lipat, 1 + p.rebah * 0.35);
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.055 * swing + s * 0.008 * (1 - swing) * (1 - k);
    this.body.rotation.set(p.condong, p.putar, p.miring);
    const held = busy && TOOLS[busy.gerak.laku]?.held ? this.tools.get(busy.gerak.laku) : null;
    // Cups stay upright however the arm is turned, until they are tipped
    if (held) held.rotation.x = -p.lengan[0] - p.condong + p.tuang;
    if (this.umbrella?.visible) this.arms[1].rotation.x = -1.15;
    this.cheer = Math.max(0, this.cheer - dt);
    this.group.position.y = this.cheer ? Math.abs(Math.sin(this.cheer * 7)) * 0.28 : 0;
    if (this.cheer) {
      this.arms[0].rotation.x = this.arms[1].rotation.x = -2.6;
    }
  }
}

/** A hen or a cat, moving with the same calls as a person. */
export class Critter {
  setUmbrella() {}
  readonly group = new THREE.Group();
  readonly height = 0.6;
  private readonly body: THREE.Mesh;
  private readonly head: THREE.Mesh;
  private readonly hen: boolean;
  private phase = Math.random() * 6;

  constructor(kind: 'ayam' | 'kucing') {
    this.hen = kind === 'ayam';
    const b = new Batch();
    const h = new Batch();
    if (this.hen) {
      const c = [0xb45309, 0xf5f5f4, 0x292524, 0xd97706][Math.floor(Math.random() * 4)];
      b.add(SPHERE, c, 0, 0.25, 0, 0, [0.12, 0.12, 0.17]).add(SPHERE, c, 0, 0.35, -0.16, 0, [0.04, 0.11, 0.07], -0.5);
      for (const x of [-0.05, 0.05]) b.add(CYL, 0xf59e0b, x, 0.08, 0.01, 0, [0.013, 0.17, 0.013]);
      h.add(SPHERE, c, 0, 0, 0, 0, [0.065, 0.075, 0.065]).add(CONE, 0xf59e0b, 0, -0.005, 0.09, 0, [0.022, 0.06, 0.022], Math.PI / 2)
        .add(SPHERE, 0xdc2626, 0, 0.08, 0, 0, [0.014, 0.034, 0.045]);
      for (const x of [-0.05, 0.05]) h.add(SPHERE, 0x111111, x, 0.015, 0.035, 0, 0.012);
    } else {
      const c = [0xf59e0b, 0x52525b, 0xf5f5f4][Math.floor(Math.random() * 3)];
      b.add(SPHERE, c, 0, 0.23, 0, 0, [0.1, 0.1, 0.22]).add(CYL, c, 0, 0.38, -0.24, 0, [0.024, 0.3, 0.024], -0.35);
      for (const x of [-0.06, 0.06]) for (const z of [-0.13, 0.13]) b.add(CYL, c, x, 0.08, z, 0, [0.026, 0.17, 0.026]);
      h.add(SPHERE, c, 0, 0, 0, 0, 0.095);
      for (const x of [-0.055, 0.055]) h.add(CONE, c, x, 0.095, 0, 0, [0.03, 0.06, 0.02]).add(SPHERE, 0x14532d, x * 0.7, 0.015, 0.082, 0, 0.015);
    }
    this.body = b.mesh();
    this.head = h.mesh();
    this.head.position.set(0, this.hen ? 0.42 : 0.33, this.hen ? 0.13 : 0.22);
    this.group.add(this.body, this.head, footShadow(this.hen ? 0.42 : 0.55));
  }

  celebrate() {}

  animate(dt: number, speed: number) {
    this.phase += dt * (speed > 5 ? 11 : 2.4);
    this.body.position.y = speed > 5 ? Math.abs(Math.sin(this.phase)) * 0.025 : 0;
    // Hens peck when they stop; cats look about
    this.head.rotation.x = this.hen && speed <= 5 ? Math.max(0, Math.sin(this.phase)) * 1.1 : 0;
    this.head.rotation.y = this.hen ? 0 : Math.sin(this.phase * 0.4) * 0.6;
  }
}

export function makeNpc(spawn: NpcSpawn): Figure | Critter {
  if (spawn.roams === 'ayam' || spawn.roams === 'kucing') return new Critter(spawn.roams);
  return new Figure(spawn.look ?? LOOKS[spawn.id] ?? LOOKS.siswa_1);
}

export function makePlayer(uniform: UniformId, gender: PlayerGender): Figure {
  return new Figure(playerLook(uniform, gender), true);
}
