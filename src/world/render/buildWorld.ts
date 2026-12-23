import * as THREE from 'three';
import { ShelfStock } from '../../types/game';
import { WALL_THICKNESS, wallRuns } from '../collision';
import { Building, Fittings, PROP_SIZE, Prop, Side, TILE_SIZE, WorldMap, isFitted } from '../mapData';
import { plantLawn } from './greenery';
import {
  BOX,
  Batch,
  CONE,
  CYL,
  LIT,
  LOWSPHERE,
  SPHERE,
  colorMat,
  glowTexture,
  groundMaterial,
  puddleTexture,
  rounded,
  signTexture,
} from './kit';

const TURN = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
const WOOD = 0xb9793f;
const WOOD_DARK = 0x8a5530;

export interface BuiltWorld {
  root: THREE.Group;
  /**
   * Buildings that can be entered. While the player is inside, the roof lifts
   * away along with whichever walls stand between them and the camera.
   */
  rooms: {
    roof: THREE.Group;
    walls: { side: Side; nx: number; nz: number; group: THREE.Group }[];
    x0: number;
    z0: number;
    x1: number;
    z1: number;
  }[];
  flag: THREE.Mesh | null;
  setStock: (stock: ShelfStock, capacity: number) => void;
  /** Puts in what the co-op has bought. */
  setFittings: (f: Fittings) => void;
  /** 0 dry, 1 soaked: darker ground and puddles the colour of the sky. */
  setWet: (amount: number, sky: THREE.Color) => void;
  /** 0 by day, 1 at night: street lamps and their pools of light. */
  setNight: (amount: number) => void;
}

function sign(text: string, bg: string, height: number): THREE.Mesh {
  const { texture, aspect } = signTexture(text, bg);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(height * aspect, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  );
}

/* ---------- perabot ---------- */

const GOODS = [0x2563eb, 0xdc2626, 0xf59e0b, 0x16a34a, 0xdb2777, 0x7c3aed, 0x0ea5e9, 0xf97316];

function propModel(p: Prop): Batch {
  const b = new Batch();
  const size = PROP_SIZE[p.kind];
  const w = size?.w ?? 1;
  const d = size?.d ?? 1;
  const tint = p.tint ?? 0xdc2626;
  switch (p.kind) {
    case 'counter':
      b.add(rounded(w, 0.86, d, 0.05), WOOD, 0, 0.43, 0)
        .add(rounded(w + 0.12, 0.09, d + 0.12, 0.04), 0xf1dfbd, 0, 0.9, 0)
        .box(WOOD_DARK, w * 0.84, 0.5, 0.02, 0, 0.44, d / 2 + 0.005)
        .add(rounded(0.42, 0.16, 0.36, 0.03), 0x334155, 0.55, 1.02, 0)
        .add(rounded(0.4, 0.3, 0.04, 0.02), 0x1e293b, 0.55, 1.26, -0.06, 0, 1, -0.2)
        .add(rounded(0.33, 0.23, 0.02, 0.01), 0x67e8f9, 0.55, 1.265, -0.085, 0, 1, -0.2)
        .add(CYL, 0xe2e8f0, -0.72, 1.02, 0.05, 0, [0.1, 0.18, 0.1])
        .add(SPHERE, 0xf87171, -0.72, 1.13, 0.05, 0, 0.075)
        .add(CYL, 0x94a3b8, -0.35, 1.02, 0, 0, [0.07, 0.17, 0.07]);
      break;
    case 'price_board':
      b.box(WOOD_DARK, w, 1.2, 0.09, 0, 1.45, 0).box(0x1f4a38, w - 0.16, 1.04, 0.03, 0, 1.45, 0.05);
      for (let r = 0; r < 4; r++) {
        b.box(0xfef3c7, 0.62, 0.05, 0.01, -0.42, 1.8 - r * 0.22, 0.07).box(0xfcd34d, 0.38, 0.05, 0.01, 0.5, 1.8 - r * 0.22, 0.07);
      }
      break;
    case 'quiz_board':
      // papan tulis hijau bertiang, dengan jam dan tanda hitung dari kapur
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) b.box(WOOD_DARK, 0.1, 2.1, 0.1, x, 1.05, 0);
      b.box(WOOD, w, 1.15, 0.08, 0, 1.4, 0).box(0x14532d, w - 0.16, 0.99, 0.03, 0, 1.4, 0.05).box(0xf59e0b, w + 0.14, 0.1, 0.3, 0, 2.12, 0.04)
        .add(CYL, 0xfffbeb, -0.52, 1.42, 0.075, 0, [0.27, 0.02, 0.27], Math.PI / 2).box(0x1f2937, 0.03, 0.18, 0.012, -0.52, 1.5, 0.095).box(0xdc2626, 0.13, 0.03, 0.012, -0.46, 1.42, 0.095)
        .box(0xfef3c7, 0.26, 0.05, 0.012, 0.1, 1.6, 0.07).box(0xfef3c7, 0.05, 0.26, 0.012, 0.1, 1.6, 0.07)
        .box(0xfef3c7, 0.26, 0.05, 0.012, 0.58, 1.6, 0.07)
        .box(0xfcd34d, 0.26, 0.05, 0.012, 0.1, 1.24, 0.07).box(0xfcd34d, 0.26, 0.05, 0.012, 0.1, 1.13, 0.07).box(0xfcd34d, 0.3, 0.05, 0.012, 0.58, 1.18, 0.07);
      break;
    case 'dream_board':
      // papan gabus bertiang, kartu impian, dan kaleng tabungan di bawahnya
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) b.box(WOOD_DARK, 0.1, 2.1, 0.1, x, 1.05, 0);
      b.box(WOOD, w, 1.15, 0.08, 0, 1.4, 0).box(0xc99a63, w - 0.16, 0.99, 0.03, 0, 1.4, 0.05).box(0x0f766e, w + 0.14, 0.1, 0.3, 0, 2.12, 0.04);
      [[-0.48, 1.62, 0xfde68a, -0.08], [0, 1.66, 0xa7f3d0, 0.05], [0.48, 1.6, 0xfbcfe8, -0.04], [-0.46, 1.18, 0xbfdbfe, 0.06]].forEach(([x, y, c, tilt]) =>
        b.add(new THREE.BoxGeometry(0.36, 0.34, 0.012).rotateZ(tilt), c, x, y, 0.072).add(SPHERE, 0xdc2626, x, y + 0.13, 0.09, 0, 0.028)
      );
      b.box(WOOD_DARK, 0.5, 0.05, 0.3, 0.45, 0.74, 0.16).add(CYL, 0xf59e0b, 0.45, 0.89, 0.18, 0, [0.12, 0.26, 0.12]).add(CYL, 0xfef3c7, 0.45, 1.03, 0.18, 0, [0.125, 0.025, 0.125]);
      break;
    case 'dream_photo':
      // foto pantai dari studi wisata, disematkan di papan
      b.box(0xffffff, 0.66, 0.44, 0.014, 0.28, 1.2, 0.09).box(0x7dd3fc, 0.58, 0.18, 0.012, 0.28, 1.31, 0.1).box(0x0ea5e9, 0.58, 0.08, 0.012, 0.28, 1.18, 0.1)
        .box(0xfde68a, 0.58, 0.1, 0.012, 0.28, 1.09, 0.1).add(SPHERE, 0xf59e0b, 0.46, 1.33, 0.105, 0, 0.04).add(SPHERE, 0x0f766e, 0.28, 1.41, 0.11, 0, 0.028);
      break;
    case 'fan':
      b.add(CYL, 0x334155, 0, 0.03, 0, 0, [0.24, 0.06, 0.24]).add(CYL, 0x94a3b8, 0, 0.6, 0, 0, [0.03, 1.15, 0.03]).add(CYL, 0x334155, 0, 1.28, -0.02, 0, [0.09, 0.2, 0.09], Math.PI / 2)
        .add(new THREE.TorusGeometry(0.33, 0.022, 8, 28), 0x0f766e, 0, 1.28, 0.12);
      for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.13, 0.56, 0.02).rotateZ((i * Math.PI) / 3), 0x7dd3fc, 0, 1.28, 0.1);
      b.add(SPHERE, 0xf8fafc, 0, 1.28, 0.13, 0, 0.06);
      break;
    case 'sink':
      b.box(0xe0f2fe, w, 1.3, 0.05, 0, 0.65, -d / 2 + 0.03).add(rounded(w, 0.16, d, 0.05), 0xf8fafc, 0, 0.78, 0).box(0xcbd5e1, w - 0.2, 0.68, 0.24, 0, 0.35, -0.08);
      for (const x of [-0.38, 0.38]) {
        b.add(CYL, 0x7dd3fc, x, 0.865, 0.04, 0, [0.22, 0.02, 0.16]).add(CYL, 0x64748b, x, 1, -0.14, 0, [0.025, 0.26, 0.025]).box(0x64748b, 0.04, 0.04, 0.18, x, 1.12, -0.07);
      }
      b.add(CYL, 0x22c55e, 0, 0.95, -0.05, 0, [0.055, 0.18, 0.055]).box(0x0f766e, 0.5, 0.18, 0.02, 0, 1.18, -d / 2 + 0.065);
      break;
    case 'juice_bar':
      // meja kecil dengan blender, gelas, dan buah
      b.add(rounded(w, 0.86, d, 0.04), 0xf97316, 0, 0.43, 0).box(0xfff7ed, w + 0.08, 0.06, d + 0.08, 0, 0.89, 0).box(0xfde68a, w - 0.3, 0.3, 0.02, 0, 0.5, d / 2 + 0.01);
      b.add(CYL, 0x334155, -0.35, 1, 0, 0, [0.12, 0.16, 0.12]).add(new THREE.CylinderGeometry(0.12, 0.08, 0.3, 16), 0xf472b6, -0.35, 1.23, 0).add(CYL, 0x334155, -0.35, 1.4, 0, 0, [0.12, 0.05, 0.12]);
      for (const [x, c] of [[0, 0xfb7185], [0.18, 0xfacc15], [0.36, 0x4ade80]]) b.add(new THREE.CylinderGeometry(0.06, 0.045, 0.2, 12), c, x, 1.02, 0.12);
      for (const [x, c] of [[0.1, 0xf97316], [0.26, 0xef4444], [0.44, 0xfacc15]]) b.add(SPHERE, c, x, 1, -0.13, 0, 0.08);
      break;
    case 'fruit_cart':
      // gerobak beratap Bang Jali, penuh pisang
      b.add(rounded(1.5, 0.5, 0.8, 0.05), 0x16a34a, 0, 0.72, 0).box(0xfef3c7, 1.2, 0.26, 0.02, 0, 0.74, 0.41);
      for (const x of [-0.7, 0.7]) for (const z of [-0.34, 0.34]) b.box(0xf8fafc, 0.05, 0.95, 0.05, x, 1.42, z);
      for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xfffbeb : 0xfacc15, 0.3, 0.07, 1.05, -0.75 + i * 0.3, 1.92, 0);
      for (const x of [-0.45, 0, 0.45]) for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.16, 0.042, 6, 12, 2.2).rotateX(-Math.PI / 2).rotateY(0.4), 0xfacc15, x, 1.02, -0.2 + i * 0.13);
      for (const x of [-0.45, 0.45]) b.add(new THREE.TorusGeometry(0.28, 0.05, 6, 18), 0x1f2937, x, 0.33, 0.44);
      break;
    case 'notice':
      // papan lipat: tas kain mendapat potongan
      for (const x of [-0.42, 0.42]) b.box(WOOD_DARK, 0.06, 1.35, 0.06, x, 0.68, 0);
      b.box(0x166534, 0.86, 0.86, 0.05, 0, 0.9, 0).box(0xfffbeb, 0.74, 0.74, 0.02, 0, 0.9, 0.035);
      b.box(0x22c55e, 0.32, 0.3, 0.02, 0, 0.98, 0.05).add(new THREE.TorusGeometry(0.09, 0.018, 6, 14, Math.PI), 0x166534, 0, 1.13, 0.05);
      for (const [y, l] of [[0.72, 0.56], [0.62, 0.4]]) b.box(0x92400e, l, 0.045, 0.02, 0, y, 0.05);
      break;
    case 'bag_rack':
      // tas kain pinjaman tergantung berjajar
      for (const x of [-0.56, 0.56]) b.box(WOOD_DARK, 0.07, 1.5, 0.07, x, 0.75, 0).box(WOOD_DARK, 0.09, 0.06, 0.4, x, 0.03, 0);
      b.box(WOOD, 1.24, 0.08, 0.08, 0, 1.46, 0);
      [0x22c55e, 0xf59e0b, 0x38bdf8, 0xf472b6].forEach((c, i) => {
        const x = -0.39 + i * 0.26;
        b.add(rounded(0.22, 0.4, 0.1, 0.03), c, x, 0.98, 0.02).add(new THREE.TorusGeometry(0.07, 0.014, 6, 14, Math.PI).scale(1, 2.6, 1), c, x, 1.18, 0.02);
      });
      break;
    case 'shelf':
      b.box(WOOD_DARK, w, 1.85, 0.05, 0, 0.93, -d / 2 + 0.03);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) b.box(WOOD, 0.09, 1.9, d, x, 0.95, 0);
      for (const y of [0.16, 0.72, 1.28, 1.88]) b.box(WOOD, w, 0.07, d, 0, y, 0);
      break;
    case 'ledger_desk':
      b.add(rounded(w, 0.08, d, 0.03), WOOD, 0, 0.76, 0).box(WOOD_DARK, w * 0.86, 0.7, d * 0.7, 0, 0.36, -0.05)
        .add(rounded(0.46, 0.05, 0.34, 0.02), 0x9f1239, 0, 0.83, 0.05)
        .box(0xfffbeb, 0.42, 0.02, 0.3, 0, 0.865, 0.05).box(0x1f2937, 0.02, 0.02, 0.24, 0.32, 0.82, 0.05, 0.4);
      break;
    case 'desk':
      b.add(rounded(w, 0.07, d, 0.02), 0xd9a466, 0, 0.72, 0);
      for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) b.box(0x64748b, 0.05, 0.7, 0.05, x, 0.35, z);
      b.box(0xffffff, 0.3, 0.015, 0.22, -0.2, 0.765, 0, 0.2).add(rounded(0.5, 0.05, 0.4, 0.02), 0xc2824a, 0, 0.42, 0.62)
        .box(0xc2824a, 0.5, 0.4, 0.05, 0, 0.66, 0.82);
      break;
    case 'canteen_table':
      b.add(rounded(w, 0.08, 0.7, 0.03), 0xf59e0b, 0, 0.72, 0);
      for (const x of [-0.7, 0.7]) b.box(0x57534e, 0.08, 0.7, 0.5, x, 0.35, 0);
      b.box(WOOD, w, 0.06, 0.24, 0, 0.42, 0.55).box(WOOD, w, 0.06, 0.24, 0, 0.42, -0.55)
        .add(CYL, 0xffffff, -0.3, 0.78, 0, 0, [0.13, 0.04, 0.13]).add(CYL, 0xf97316, 0.3, 0.84, 0.05, 0, [0.06, 0.16, 0.06]);
      break;
    case 'food_stall':
      b.add(rounded(w, 0.9, d, 0.05), 0xe07a2f, 0, 0.45, 0).box(0xfff7ed, w + 0.1, 0.07, d + 0.1, 0, 0.93, 0);
      [0xb45309, 0x65a30d, 0xfef3c7].forEach((c, i) =>
        b.add(CYL, 0x94a3b8, -0.8 + i * 0.6, 1.04, 0, 0, [0.22, 0.16, 0.22]).add(SPHERE, c, -0.8 + i * 0.6, 1.1, 0, 0, [0.19, 0.07, 0.19])
      );
      b.add(CYL, 0xbae6fd, 0.95, 1.2, 0, 0, [0.16, 0.46, 0.16]).add(CYL, 0xd97706, 0.95, 1.12, 0, 0, [0.14, 0.3, 0.14]);
      break;
    case 'bookshelf':
      b.box(WOOD_DARK, w, 2.1, d, 0, 1.05, -0.02);
      for (let r = 0; r < 4; r++) {
        b.box(0x5b3417, w - 0.14, 0.4, 0.05, 0, 0.32 + r * 0.5, d / 2 - 0.02);
        for (let i = 0; i < 15; i++) {
          if ((i * 7 + r * 5) % 11 === 0) continue;
          const h = 0.27 + ((i * 13 + r * 7) % 5) * 0.022;
          b.box(GOODS[(i * 3 + r) % GOODS.length], 0.1, h, 0.12, -w / 2 + 0.2 + i * 0.143, 0.14 + r * 0.5 + h / 2, d / 2 + 0.02);
        }
      }
      break;
    case 'reading_table':
      b.add(rounded(w, 0.08, d * 0.75, 0.03), 0xc99058, 0, 0.72, 0);
      for (const x of [-0.9, 0.9]) b.box(WOOD_DARK, 0.09, 0.7, 0.6, x, 0.35, 0);
      b.box(0x2563eb, 0.32, 0.05, 0.24, -0.5, 0.79, 0, 0.3).box(0xffffff, 0.4, 0.02, 0.28, 0.35, 0.775, 0.05);
      for (const x of [-0.55, 0.55]) for (const z of [-0.52, 0.52]) b.add(CYL, 0x1e40af, x, 0.24, z, 0, [0.17, 0.46, 0.17]);
      break;
    case 'boxes':
      b.add(rounded(0.7, 0.6, 0.66, 0.02), 0xc68b4f, -0.28, 0.3, 0).add(rounded(0.62, 0.52, 0.6, 0.02), 0xb87a40, 0.36, 0.26, 0.08, 0.2)
        .add(rounded(0.56, 0.5, 0.52, 0.02), 0xd29a5e, -0.12, 0.85, 0.02, -0.25).box(0xf1e0bd, 0.1, 0.61, 0.67, -0.28, 0.3, 0);
      break;
    case 'sacks':
      [[-0.32, 0.26, 0, 0xe7d8b5], [0.3, 0.26, 0.12, 0xdcc99c], [-0.02, 0.62, 0.05, 0xefe3c6]].forEach(([x, y, z, c], i) =>
        b.add(SPHERE, c, x, y, z, i * 0.7, [0.36, 0.24, 0.42])
      );
      break;
    case 'pallet_rack':
      for (const x of [-w / 2 + 0.06, 0, w / 2 - 0.06]) for (const z of [-d / 2 + 0.06, d / 2 - 0.06]) b.box(0x1d4ed8, 0.1, 2.6, 0.1, x, 1.3, z);
      [0.14, 1, 1.86].forEach((y, r) => {
        b.box(0xf97316, w, 0.09, d, 0, y, 0);
        for (let i = 0; i < 4; i++) {
          if ((i + r * 3) % 7 === 6) continue;
          const h = 0.46 + ((i * 5 + r * 3) % 3) * 0.08;
          b.add(rounded(0.74, h, 0.84, 0.03), [0xc68b4f, 0xb87a40, 0xd9a56a, 0x9fb7c9][(i + r) % 4], -1.32 + i * 0.88, y + 0.05 + h / 2, 0);
        }
      });
      break;
    case 'scale':
      b.add(rounded(0.8, 0.16, 0.7, 0.04), 0x475569, 0, 0.08, 0).box(0x64748b, 0.09, 1, 0.09, 0, 0.62, -0.28)
        .add(CYL, 0xf8fafc, 0, 1.12, -0.24, 0, [0.22, 0.07, 0.22], Math.PI / 2).box(0xdc2626, 0.02, 0.17, 0.02, 0.03, 1.15, -0.19)
        .add(SPHERE, 0xe7d8b5, 0, 0.32, 0.04, 0, [0.28, 0.2, 0.28]);
      break;
    case 'market_stall': {
      b.box(WOOD, w, 0.08, d, 0, 0.78, 0);
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) b.box(WOOD_DARK, 0.08, 2.2, 0.08, x, 1.1, z);
      for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xfffbeb : tint, w / 6 + 0.01, 0.05, d + 0.75, -w / 2 + (i + 0.5) * (w / 6), 2.24, 0.14, 0);
      const veg = [0xef4444, 0x65a30d, 0xf97316, 0xfacc15];
      for (let i = 0; i < 4; i++) {
        const x = -0.96 + i * 0.64;
        b.box(WOOD_DARK, 0.56, 0.14, 0.8, x, 0.88, 0);
        for (let k = 0; k < 6; k++) b.add(LOWSPHERE, veg[(i + (tint % 4)) % 4], x - 0.15 + (k % 2) * 0.3, 0.98, -0.25 + Math.floor(k / 2) * 0.25, k, 0.13);
      }
      break;
    }
    case 'plant_bed':
      b.add(rounded(w, 0.26, d, 0.05), 0x7a5233, 0, 0.13, 0);
      for (let i = 0; i < 8; i++) for (const z of [-0.26, 0.26]) {
        const x = -w / 2 + 0.28 + i * 0.41;
        b.add(LOWSPHERE, 0x4d9a3c, x, 0.42, z, i, [0.17, 0.2, 0.17]);
        if (p.tint === 0xd9483b) b.add(SPHERE, tint, x + 0.08, 0.42, z + 0.1, 0, 0.065);
        else b.add(CONE, tint, x, 0.6, z, 0, [0.09, 0.2, 0.09]);
      }
      break;
    case 'bike_rack': {
      b.box(0x64748b, w, 0.06, 0.06, 0, 0.42, -0.4);
      const wheel = new THREE.TorusGeometry(0.29, 0.035, 6, 18);
      for (let i = 0; i < 4; i++) {
        const x = -1.12 + i * 0.75;
        const c = GOODS[(i * 3 + Math.round(p.x)) % 8];
        b.add(wheel, 0x1f2937, x, 0.31, -0.42, Math.PI / 2).add(wheel, 0x1f2937, x, 0.31, 0.44, Math.PI / 2)
          .box(c, 0.05, 0.05, 0.72, x, 0.62, 0).box(c, 0.05, 0.4, 0.05, x, 0.45, 0.02)
          .box(0x111827, 0.13, 0.05, 0.22, x, 0.77, 0.2).box(0x94a3b8, 0.4, 0.04, 0.04, x, 0.84, -0.36);
      }
      break;
    }
    case 'flagpole':
      b.add(CYL, 0xd6d3d1, 0, 0.12, 0, 0, [0.42, 0.24, 0.42]).add(CYL, 0xf5f5f4, 0, 2.7, 0, 0, [0.045, 5.2, 0.045]).add(SPHERE, 0xfbbf24, 0, 5.34, 0, 0, 0.1);
      break;
    case 'hoop':
      b.add(CYL, 0x475569, 0, 1.5, 0, 0, [0.07, 3, 0.07]).box(0xffffff, 0.06, 0.85, 1.2, 0.42, 2.9, 0).box(0xdc2626, 0.07, 0.34, 0.46, 0.43, 2.76, 0)
        .box(0x475569, 0.42, 0.07, 0.07, 0.2, 2.85, 0).add(new THREE.TorusGeometry(0.23, 0.025, 6, 18), 0xf97316, 0.7, 2.6, 0, 0, 1, Math.PI / 2);
      break;
    case 'bench':
      for (const z of [-0.1, 0.1]) b.box(WOOD, w, 0.06, 0.17, 0, 0.42, z + 0.03);
      b.box(WOOD, w, 0.16, 0.05, 0, 0.66, -0.2).box(WOOD, w, 0.1, 0.05, 0, 0.84, -0.22);
      for (const x of [-0.65, 0.65]) b.box(0x374151, 0.07, 0.42, 0.42, x, 0.21, 0).box(0x374151, 0.06, 0.5, 0.05, x, 0.66, -0.24);
      break;
    case 'tree': {
      const k = 0.9 + ((p.x * 7 + p.y * 3) % 5) * 0.06;
      b.add(new THREE.CylinderGeometry(0.13, 0.22, 1.5, 12), 0x8a5a34, 0, 0.75 * k, 0, 0, k);
      const leaf = [0x4f9a3d, 0x5cab47, 0x6dbb55, 0x458a36];
      [[0, 2.15, 0, 0.95], [0.62, 1.85, 0.2, 0.66], [-0.6, 1.9, -0.12, 0.7], [0.08, 1.85, 0.62, 0.64], [-0.1, 1.95, -0.6, 0.66], [0.05, 2.8, 0.05, 0.62]].forEach(
        ([x, y, z, r], i) => b.leaves(leaf[i % 4], x * k, y * k, z * k, i + p.x, r * k)
      );
      break;
    }
    case 'palm': {
      for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 7), i % 2 ? 0x9a7148 : 0x8c653f, i * 0.045, 0.34 + i * 0.64, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.add(SPHERE, i % 2 ? 0x4d9a3c : 0x3d8432, 0.26 + Math.cos(a) * 0.78, 3.92, -Math.sin(a) * 0.78, a, [0.86, 0.045, 0.2], 0, -0.36);
      }
      for (const a of [0, 2.1, 4.2]) b.add(SPHERE, 0x6b8e23, 0.26 + Math.cos(a) * 0.18, 3.82, Math.sin(a) * 0.18, 0, 0.12);
      break;
    }
    case 'bush':
      b.leaves(0x4f9a3d, 0, 0.3, 0, 0, [0.46, 0.38, 0.42]).leaves(0x63b04c, 0.24, 0.26, 0.12, 1, 0.27);
      for (const [x, y, z] of [[0.1, 0.62, 0.15], [-0.22, 0.52, 0.2], [0.34, 0.44, 0.25]]) b.add(SPHERE, 0xf472b6, x, y, z, 0, 0.06);
      break;
    case 'lamp':
      b.add(CYL, 0x334155, 0, 1.5, 0, 0, [0.05, 3, 0.05]).add(CYL, 0x334155, 0, 0.1, 0, 0, [0.16, 0.2, 0.16]).add(SPHERE, 0xfef3c7, 0, 3.05, 0, 0, 0.19).add(CONE, 0x334155, 0, 3.26, 0, 0, [0.26, 0.16, 0.26]);
      break;
    case 'cart':
      b.add(rounded(1.5, 0.7, 0.8, 0.05), 0x0ea5e9, 0, 0.68, 0).box(0xe0f2fe, 1.3, 0.5, 0.05, 0, 1.32, 0.32);
      for (const x of [-0.7, 0.7]) b.box(0xf8fafc, 0.05, 0.85, 0.05, x, 1.4, 0.34).box(0xf8fafc, 0.05, 0.85, 0.05, x, 1.4, -0.34);
      b.box(0xf59e0b, 1.75, 0.08, 1, 0, 1.86, 0);
      for (const x of [-0.45, 0.45]) b.add(new THREE.TorusGeometry(0.24, 0.05, 6, 16), 0x1f2937, x, 0.28, 0.44);
      break;
    case 'bins':
      [0x16a34a, 0xeab308, 0x2563eb].forEach((c, i) => b.add(rounded(0.36, 0.66, 0.4, 0.04), c, -0.42 + i * 0.42, 0.35, 0).add(rounded(0.4, 0.09, 0.44, 0.03), 0x1f2937, -0.42 + i * 0.42, 0.72, 0));
      break;
    case 'bed':
      b.box(WOOD_DARK, w, 0.32, d, 0, 0.18, 0).box(WOOD_DARK, w, 0.95, 0.09, 0, 0.5, d / 2 - 0.04)
        .add(rounded(w - 0.08, 0.22, d - 0.14, 0.08), 0xfffbeb, 0, 0.42, -0.02)
        .add(rounded(w - 0.02, 0.2, d * 0.62, 0.08), 0x0f766e, 0, 0.48, -0.36)
        .box(0xfcd34d, w, 0.03, 0.16, 0, 0.59, 0.24)
        .add(rounded(0.78, 0.17, 0.42, 0.08), 0xffffff, 0, 0.6, 0.74);
      break;
    case 'nightstand':
      b.add(rounded(w, 0.6, d, 0.03), WOOD, 0, 0.3, 0).box(WOOD_DARK, w * 0.8, 0.03, 0.02, 0, 0.36, d / 2)
        .add(CYL, 0xdc2626, 0, 0.74, 0, 0, [0.13, 0.09, 0.13], Math.PI / 2).add(CYL, 0xfffbeb, 0, 0.74, 0.02, 0, [0.1, 0.09, 0.1], Math.PI / 2)
        .add(SPHERE, 0xfbbf24, -0.09, 0.87, 0, 0, 0.045).add(SPHERE, 0xfbbf24, 0.09, 0.87, 0, 0, 0.045);
      break;
    case 'dining_table':
      b.add(rounded(w, 0.08, d, 0.03), 0xd9a466, 0, 0.74, 0);
      for (const [x, z] of [[-0.35, -0.68], [0.35, 0.68]]) b.add(CYL, WOOD, x, 0.42, z, 0, [0.19, 0.06, 0.19]).add(CYL, WOOD_DARK, x, 0.2, z, 0, [0.12, 0.4, 0.12]);
      for (const x of [-0.7, 0.7]) for (const z of [-0.36, 0.36]) b.box(WOOD_DARK, 0.07, 0.7, 0.07, x, 0.36, z);
      // sepiring gizi seimbang: nasi, sayur, telur, pisang
      b.add(CYL, 0xffffff, -0.35, 0.8, 0, 0, [0.24, 0.03, 0.24]).add(SPHERE, 0xfefce8, -0.43, 0.83, -0.06, 0, [0.11, 0.07, 0.1])
        .add(SPHERE, 0x3f9142, -0.27, 0.83, -0.06, 0, [0.1, 0.05, 0.1]).add(SPHERE, 0xfbbf24, -0.42, 0.83, 0.1, 0, [0.07, 0.04, 0.07]).add(SPHERE, 0xf97316, -0.27, 0.83, 0.1, 0, [0.08, 0.04, 0.06])
        .add(CYL, 0xbae6fd, 0.15, 0.88, 0.1, 0, [0.07, 0.2, 0.07]).add(rounded(0.16, 0.34, 0.12, 0.03), 0x65a30d, 0.5, 0.95, 0).box(0xffffff, 0.13, 0.15, 0.01, 0.5, 0.95, 0.065);
      break;
    case 'stove':
      b.add(rounded(w, 0.86, d, 0.03), 0xf3ead9, 0, 0.43, 0).box(0x64748b, w + 0.06, 0.07, d + 0.06, 0, 0.9, 0)
        .box(0x1f2937, 0.9, 0.05, 0.5, -0.7, 0.95, 0).add(CYL, 0x94a3b8, -0.9, 1.06, 0, 0, [0.19, 0.18, 0.19]).add(CYL, 0x334155, -0.48, 1.01, 0, 0, [0.17, 0.08, 0.17])
        .add(CYL, 0x38bdf8, 0.95, 1.2, 0, 0, [0.17, 0.5, 0.17]).box(0xcbd5e1, 0.6, 0.02, 0.4, 0.25, 0.945, 0);
      break;
    case 'sofa':
      b.add(rounded(w, 0.36, d, 0.08), 0x3b6ea5, 0, 0.28, 0).add(rounded(w, 0.6, 0.24, 0.08), 0x335f8f, 0, 0.62, -d / 2 + 0.12);
      for (const x of [-w / 2 + 0.11, w / 2 - 0.11]) b.add(rounded(0.22, 0.52, d, 0.07), 0x335f8f, x, 0.36, 0);
      b.add(rounded(0.36, 0.34, 0.12, 0.05), 0xfcd34d, -0.6, 0.62, -0.08, 0.2, 1, -0.3).add(rounded(0.36, 0.34, 0.12, 0.05), 0xf87171, 0.6, 0.62, -0.08, -0.2, 1, -0.3);
      break;
    case 'rug':
      b.box(tint, 0.95, 0.02, 1.7, 0, 0.05, 0).box(0xfde68a, 0.8, 0.022, 1.54, 0, 0.052, 0).box(tint, 0.72, 0.024, 1.46, 0, 0.054, 0);
      break;
    case 'goal':
      for (const z of [-1.25, 1.25]) b.box(0xffffff, 0.09, 1.6, 0.09, 0.28, 0.8, z).box(0xe5e7eb, 0.05, 1.7, 0.05, -0.02, 0.8, z);
      b.box(0xffffff, 0.09, 0.09, 2.6, 0.28, 1.6, 0);
      for (let i = 0; i < 9; i++) b.box(0xe2e8f0, 0.02, 1.55, 0.02, -0.2, 0.78, -1.2 + i * 0.3);
      for (let i = 0; i < 5; i++) b.box(0xe2e8f0, 0.02, 0.02, 2.5, -0.2, 0.2 + i * 0.33, 0);
      break;
    case 'whiteboard':
      b.box(0x94a3b8, w, 1.2, 0.07, 0, 1.45, 0).box(0xffffff, w - 0.12, 1.08, 0.03, 0, 1.45, 0.04);
      for (let r = 0; r < 4; r++) b.box(r ? 0x1e3a8a : 0xb91c1c, [1.1, 1.7, 1.4, 1.8][r], 0.045, 0.01, -0.3 + [0, 0.24, 0.1, 0.3][r], 1.84 - r * 0.24, 0.06);
      break;
    case 'bath':
      // bak mandi keramik, gayung, dan handuk
      b.add(rounded(1, 0.8, d, 0.05), 0x7dd3c8, -0.35, 0.4, 0).box(0xe0f7f4, 0.84, 0.06, d - 0.16, -0.35, 0.79, 0).box(0x38bdf8, 0.8, 0.03, d - 0.2, -0.35, 0.81, 0)
        .add(CYL, 0xf43f5e, -0.15, 0.86, 0.2, 0, [0.1, 0.09, 0.1]).box(0xf43f5e, 0.2, 0.025, 0.035, 0.03, 0.89, 0.2)
        .add(CYL, 0x94a3b8, 0.55, 0.85, -d / 2 + 0.1, 0, [0.025, 1.7, 0.025]).add(CYL, 0xcbd5e1, 0.55, 1.68, -d / 2 + 0.24, 0, [0.11, 0.04, 0.11])
        .box(0xbae6fd, 0.7, 0.03, d, 0.55, 0.03, 0);
      break;
    case 'dispenser':
      b.add(rounded(w, 0.95, d, 0.05), 0xf8fafc, 0, 0.48, 0).add(CYL, 0x7dd3fc, 0, 1.18, 0, 0, [0.17, 0.42, 0.17])
        .box(0x1e293b, 0.3, 0.2, 0.02, 0, 0.66, d / 2).box(0xdc2626, 0.05, 0.06, 0.06, -0.08, 0.7, d / 2 + 0.02).box(0x2563eb, 0.05, 0.06, 0.06, 0.08, 0.7, d / 2 + 0.02);
      break;
    case 'fridge':
      b.add(rounded(w, 1.9, d, 0.05), 0xf1f5f9, 0, 0.95, 0).box(0x0f766e, w - 0.06, 0.26, 0.02, 0, 1.72, d / 2)
        .box(0x0b3b4a, w - 0.14, 1.36, 0.02, 0, 0.86, d / 2 + 0.002).box(0xffffff, 0.03, 0.5, 0.04, w / 2 - 0.1, 0.95, d / 2 + 0.03);
      for (let r = 0; r < 4; r++) {
        b.box(0xcbd5e1, w - 0.16, 0.02, 0.03, 0, 0.26 + r * 0.33, d / 2 + 0.012);
        for (let i = 0; i < 6; i++) b.add(CYL, GOODS[(i + r * 2) % 8], -0.29 + i * 0.115, 0.37 + r * 0.33, d / 2 + 0.012, 0, [0.036, 0.19, 0.022]);
      }
      break;
    case 'freezer':
      b.add(rounded(w, 0.82, d, 0.06), 0xf8fafc, 0, 0.41, 0).box(0x2563eb, w - 0.1, 0.2, 0.02, 0, 0.5, d / 2)
        .box(0x7dd3fc, w - 0.14, 0.03, d - 0.14, 0, 0.83, 0).box(0xffffff, 0.04, 0.05, d - 0.1, 0, 0.84, 0);
      for (let i = 0; i < 6; i++) b.add(CONE, GOODS[i], -0.45 + i * 0.18, 0.5, d / 2 + 0.02, 0, [0.045, 0.13, 0.02], Math.PI);
      break;
    case 'showcase':
      b.add(rounded(w, 0.46, d, 0.04), WOOD, 0, 0.23, 0).box(0xe0f2fe, w - 0.06, 0.44, d - 0.06, 0, 0.7, 0).box(0xf1dfbd, w, 0.05, d, 0, 0.95, 0);
      for (let i = 0; i < 5; i++) b.add(rounded(0.12, 0.15, 0.03, 0.02), GOODS[i + 1], -0.32 + i * 0.16, 0.62, d / 2 - 0.01).add(rounded(0.12, 0.12, 0.03, 0.02), GOODS[(i + 5) % 8], -0.32 + i * 0.16, 0.83, d / 2 - 0.01);
      break;
    case 'island':
      b.add(rounded(w, 0.6, d, 0.05), WOOD, 0, 0.3, 0).add(rounded(w * 0.94, 0.08, d * 0.94, 0.03), 0xf1dfbd, 0, 0.62, 0).box(WOOD_DARK, w * 0.9, 0.3, 0.05, 0, 0.8, 0).box(0xf1dfbd, w * 0.9, 0.05, d * 0.5, 0, 0.95, 0);
      for (const z of [-0.26, 0.26]) for (let i = 0; i < 7; i++) b.add(rounded(0.16, 0.18, 0.16, 0.03), GOODS[(i * 3 + (z > 0 ? 1 : 4)) % 8], -0.63 + i * 0.21, 0.75, z);
      for (let i = 0; i < 6; i++) b.add(CYL, GOODS[(i * 5 + 2) % 8], -0.55 + i * 0.22, 1.05, 0, 0, [0.055, 0.17, 0.055]);
      break;
    case 'wall_shelf':
      for (const y of [2.12, 2.46]) b.box(WOOD, 2.3, 0.05, 0.3, 0, y, 0);
      for (let i = 0; i < 10; i++) b.add(rounded(0.17, 0.2, 0.2, 0.02), GOODS[(i * 3 + 1) % 8], -1 + i * 0.22, 2.25, 0).add(rounded(0.17, 0.16, 0.18, 0.02), GOODS[(i * 5 + 2) % 8], -1 + i * 0.22, 2.57, 0);
      break;
    case 'planter':
      b.add(new THREE.CylinderGeometry(0.27, 0.2, 0.42, 20), 0xc2552d, 0, 0.21, 0).leaves(0x4f9a3d, 0, 0.62, 0, p.x, [0.32, 0.34, 0.32]);
      for (let i = 0; i < 7; i++) b.add(SPHERE, i % 2 ? 0xfacc15 : 0xf472b6, Math.cos(i * 0.9) * 0.28, 0.66 + (i % 3) * 0.1, Math.sin(i * 0.9) * 0.28, 0, 0.06);
      break;
    case 'bunting': {
      const colours = [0xdc2626, 0xfffbeb, 0x2563eb, 0xfbbf24, 0x16a34a];
      for (let i = 0; i < 27; i++) {
        const t = i / 26;
        const y = 2.42 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.2;
        b.add(CONE, colours[i % 5], -5.2 + t * 10.4, y, 0, 0, [0.13, 0.27, 0.012], Math.PI).add(SPHERE, 0x7a4a26, -5.2 + t * 10.4, y + 0.14, 0, 0, [0.2, 0.014, 0.014]);
      }
      break;
    }
    case 'trophy':
      b.add(rounded(w, 0.8, d, 0.04), WOOD_DARK, 0, 0.4, 0).add(CYL, 0x1f2937, 0, 0.86, 0, 0, [0.17, 0.12, 0.17]).add(CYL, 0xfbbf24, 0, 0.99, 0, 0, [0.04, 0.16, 0.04])
        .add(new THREE.CylinderGeometry(0.19, 0.08, 0.3, 22), 0xfbbf24, 0, 1.2, 0).add(CYL, 0xfde68a, 0, 1.35, 0, 0, [0.2, 0.03, 0.2]);
      for (const x of [-0.2, 0.2]) b.add(new THREE.TorusGeometry(0.085, 0.02, 8, 18), 0xfbbf24, x, 1.22, 0);
      break;
    case 'portal':
      b.add(CYL, 0xf59e0b, 0, 0.02, 0, 0, [0.85, 0.04, 0.85]).add(CYL, 0xfffbeb, 0, 0.035, 0, 0, [0.68, 0.04, 0.68]);
      break;
  }
  return b;
}

/* ---------- rak berisi barang ---------- */

function stockedShelf(p: Prop): { mesh: THREE.InstancedMesh; slots: number } {
  const perRow = 11;
  const rows = [0.2, 0.76, 1.32];
  const slots = perRow * rows.length * 2;
  const mesh = new THREE.InstancedMesh(
    p.stockKey === 'snack' ? rounded(0.17, 0.26, 0.12, 0.05) : p.stockKey === 'atribut' ? rounded(0.19, 0.12, 0.22, 0.03) : rounded(0.13, 0.28, 0.2, 0.012),
    new THREE.MeshLambertMaterial(),
    slots
  );
  const palette = { alatTulis: [0x2563eb, 0xdb2777, 0x16a34a, 0xf59e0b], snack: [0xf97316, 0xfacc15, 0xdc2626, 0x84cc16], atribut: [0xf8fafc, 0x1e3a8a, 0xb91c1c, 0xe2e8f0] }[p.stockKey!];
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  let i = 0;
  // front row first, so a shelf running low still has a tidy face
  for (const z of [0.14, -0.12]) {
    rows.forEach((y, r) => {
      for (let k = 0; k < perRow; k++) {
        m.makeTranslation(-1.1 + k * 0.22, y + (p.stockKey === 'atribut' ? 0.06 : 0.14), z);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(palette[(Math.floor(k / 3) + r) % 4]));
        i++;
      }
    });
  }
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  return { mesh, slots };
}

/* ---------- gedung ---------- */

const OUTWARD: Record<Side, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

function buildHouse(b: Building, solid: Batch, root: THREE.Group, rooms: BuiltWorld['rooms']) {
  const sides = { n: new Batch(), s: new Batch(), e: new Batch(), w: new Batch() };
  const sideOf = (r: { x1: number; y1: number; x2: number; y2: number }): Side | null => {
    if (r.y1 === r.y2) return Math.abs(r.y1 - b.y) < 0.3 ? 'n' : Math.abs(r.y1 - b.y - b.h) < 0.3 ? 's' : null;
    return Math.abs(r.x1 - b.x) < 0.3 ? 'w' : Math.abs(r.x1 - b.x - b.w) < 0.3 ? 'e' : null;
  };
  const t = WALL_THICKNESS;
  const H = b.wallHeight;
  const lowH = b.partitionHeight ?? b.wallHeight;
  const runs = b.closed
    ? wallRuns({ ...b, doors: [], partitions: [] })
    : wallRuns(b);
  for (const r of runs) {
    const horizontal = r.y1 === r.y2;
    const side = b.closed ? null : sideOf(r);
    const shell = side ? sides[side] : solid;
    const inner = !b.closed && !side;
    const top = inner ? lowH : H;
    const len = horizontal ? r.x2 - r.x1 : r.y2 - r.y1;
    const cx = (r.x1 + r.x2) / 2;
    const cz = (r.y1 + r.y2) / 2;
    const put = (color: number, h: number, y: number, thick: number, l = len, along = 0) =>
      horizontal
        ? shell.box(color, l, h, thick, cx + along, y, cz)
        : shell.box(color, thick, h, l, cx, y, cz + along);
    put(b.wall, top, top / 2, t, len + t);
    put(b.trim, 0.42, 0.21, t + 0.05, len + t);
    put(b.trim, 0.14, top - 0.05, t + 0.06, len + t + 0.06);
    const n = top < 2.3 ? 0 : Math.floor((len - 0.6) / 2);
    for (let i = 0; i < n; i++) {
      const at = (i - (n - 1) / 2) * 2;
      put(0xffffff, 1.06, 1.75, t + 0.07, 1.22, at);
      put(0x9bd3ea, 0.9, 1.75, t + 0.09, 1.06, at);
      put(0xffffff, 0.92, 1.75, t + 0.11, 0.06, at);
    }
  }
  // lintels, so doorways read as doorways
  for (const d of b.doors) {
    const w = d.to - d.from;
    const shell = sides[d.side];
    const mid = (d.from + d.to) / 2;
    const ns = d.side === 'n' || d.side === 's';
    const x = ns ? mid : d.side === 'w' ? b.x + t / 2 : b.x + b.w - t / 2;
    const z = ns ? (d.side === 'n' ? b.y + t / 2 : b.y + b.h - t / 2) : mid;
    shell.box(b.wall, ns ? w : t, H - 2.35, ns ? t : w, x, 2.35 + (H - 2.35) / 2, z);
    shell.box(b.trim, ns ? w + 0.1 : t + 0.08, 0.12, ns ? t + 0.08 : w + 0.1, x, 2.33, z);
  }
  if (b.closed) {
    solid.box(b.trim, 1.1, 2, 0.08, b.x + b.w / 2, 1, b.y - 0.02).box(0xfbbf24, 0.08, 0.08, 0.06, b.x + b.w / 2 + 0.36, 1, b.y - 0.07);
  } else {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), groundMaterial(b.floor, b.w, b.h));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(b.x + b.w / 2, 0.035, b.y + b.h / 2);
    floor.receiveShadow = true;
    root.add(floor);
  }

  // Pelana roof running along the longer side
  const roof = new THREE.Group();
  const over = 0.7;
  const long = b.w >= b.h ? b.w : b.h;
  const span = b.w >= b.h ? b.h : b.w;
  const rise = Math.min(2.4, span * 0.26);
  const half = span / 2 + over;
  const slope = Math.atan2(rise, span / 2);
  const slab = half / Math.cos(slope);
  const rb = new Batch();
  for (const side of [-1, 1]) {
    const y = H + rise - (half * Math.tan(slope)) / 2;
    rb.add(BOX, b.roof, 0, y + 0.08, (side * half) / 2, 0, [long + over * 2, 0.16, slab], side * slope);
    const ribs = Math.round((long + over * 2) / 0.75);
    const dark = new THREE.Color(b.roof).multiplyScalar(0.8).getHex();
    for (let i = 0; i <= ribs; i++) {
      rb.add(BOX, dark, -(long / 2 + over) + (i * (long + over * 2)) / ribs, y + 0.17, (side * half) / 2, 0, [0.09, 0.07, slab], side * slope);
    }
  }
  rb.box(new THREE.Color(b.roof).multiplyScalar(0.65).getHex(), long + over * 2 + 0.1, 0.2, 0.34, 0, H + rise + 0.14, 0);
  const tri = new THREE.Shape([new THREE.Vector2(-span / 2, 0), new THREE.Vector2(span / 2, 0), new THREE.Vector2(0, rise)]);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: t, bevelEnabled: false });
  for (const side of [-1, 1]) rb.add(gable, b.wall, side * (long / 2 - t / 2) - t / 2, H, 0, Math.PI / 2);
  if (b.dome) {
    const y = H + rise;
    rb.add(CYL, b.wall, 0, y + 0.2, 0, 0, [1.05, 0.7, 1.05]).add(SPHERE, 0xfbbf24, 0, y + 0.6, 0, 0, [1.12, 1.15, 1.12])
      .add(CONE, 0xfbbf24, 0, y + 1.9, 0, 0, [0.12, 0.5, 0.12]).add(SPHERE, 0xfde68a, 0, y + 2.2, 0, 0, 0.1);
  }
  roof.add(rb.mesh(b.closed ? LIT : LIT.clone()));
  roof.position.set(b.x + b.w / 2, 0, b.y + b.h / 2);
  if (b.w < b.h) roof.rotation.y = Math.PI / 2;
  root.add(roof);
  const walls = (['n', 's', 'e', 'w'] as const).map((side) => {
    const group = new THREE.Group();
    if (!sides[side].empty) group.add(sides[side].mesh(LIT.clone()));
    root.add(group);
    return { side, nx: OUTWARD[side][0], nz: OUTWARD[side][1], group };
  });
  if (!b.closed) rooms.push({ roof, walls, x0: b.x, z0: b.y, x1: b.x + b.w, z1: b.y + b.h });

  const s = sign(b.sign.text, b.sign.bg, 0.62);
  const face: Record<Side, [number, number, number]> = {
    s: [b.x + b.w / 2, b.y + b.h + 0.14, 0],
    n: [b.x + b.w / 2, b.y - 0.14, Math.PI],
    e: [b.x + b.w + 0.14, b.y + b.h / 2, Math.PI / 2],
    w: [b.x - 0.14, b.y + b.h / 2, -Math.PI / 2],
  };
  const [sx, sz, ry] = face[b.sign.side];
  s.position.set(sx, H - 0.42, sz);
  s.rotation.y = ry;
  // Under the eaves a sign is out of sight from above, so hang it on the edge
  if ((b.sign.side === 's' || b.sign.side === 'n') === b.w >= b.h) {
    const [ox, oz] = OUTWARD[b.sign.side];
    s.position.set(sx + ox * (over - 0.02), H + 0.02, sz + oz * (over - 0.02));
  }
  walls.find((w) => w.side === b.sign.side)!.group.add(s);
}

/** Shallow pools on the hard ground, which show only when it is wet. */
function puddlesOn(map: WorldMap): THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const hard = map.grounds.filter((g) => ['paving', 'road', 'court', 'track', 'soil'].includes(g.kind) && Math.min(g.w, g.h) > 1.4);
  const indoors = (x: number, y: number) => map.buildings.some((b) => x > b.x - 0.8 && x < b.x + b.w + 0.8 && y > b.y - 0.8 && y < b.y + b.h + 0.8);
  const spots: THREE.Matrix4[] = [];
  let n = 1;
  const r = () => Math.abs(Math.sin(n++ * 91.7) * 43758.5) % 1;
  for (const g of hard) {
    for (let i = 0; i < Math.ceil((g.w * g.h) / 24); i++) {
      const size = 0.9 + r() * 1.3;
      const x = g.x + 0.8 + r() * (g.w - 1.6);
      const y = g.y + 0.8 + r() * (g.h - 1.6);
      if (indoors(x, y)) continue;
      spots.push(new THREE.Matrix4().makeRotationY(r() * 6.3).scale(new THREE.Vector3(size * 1.4, 1, size)).setPosition(x, 0.066 + (i % 5) * 0.0006, y));
    }
  }
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: puddleTexture(), transparent: true, depthWrite: false }),
    spots.length
  );
  spots.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.computeBoundingSphere();
  mesh.visible = false;
  return mesh;
}

export function buildWorld(map: WorldMap): BuiltWorld {
  const root = new THREE.Group();
  const rooms: BuiltWorld['rooms'] = [];

  // Meadow running past the edge, so the map never ends in a cliff
  const pad = 40;
  const outdoors: THREE.MeshLambertMaterial[] = [];
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(map.cols + pad * 2, map.rows + pad * 2),
    groundMaterial('grass', map.cols + pad * 2, map.rows + pad * 2)
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(map.cols / 2, 0, map.rows / 2);
  lawn.receiveShadow = true;
  root.add(lawn, plantLawn(map));
  outdoors.push(lawn.material);
  map.grounds.forEach((g, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(g.w, g.h), groundMaterial(g.kind, g.w, g.h));
    m.rotation.x = -Math.PI / 2;
    m.position.set(g.x + g.w / 2, 0.008 + i * 0.0015, g.y + g.h / 2);
    m.receiveShadow = true;
    root.add(m);
    outdoors.push(m.material);
  });

  const puddles = puddlesOn(map);
  root.add(puddles);

  const paint = new Batch();
  for (const g of map.grounds) {
    if (g.kind === 'road') {
      if (g.w >= g.h) for (let x = g.x + 0.8; x < g.x + g.w - 0.8; x += 2) paint.box(0xfde68a, 1, 0.01, 0.12, x, 0.045, g.y + g.h / 2);
      if (g.h > g.w) {
        for (let z = g.y + 0.8; z < g.y + g.h - 0.8; z += 2) paint.box(0xfde68a, 0.12, 0.01, 1, g.x + g.w / 2, 0.05, z);
        continue;
      }
      paint.box(0xe5e7eb, g.w, 0.09, 0.14, g.x + g.w / 2, 0.045, g.y).box(0xe5e7eb, g.w, 0.09, 0.14, g.x + g.w / 2, 0.045, g.y + g.h);
    }
    if (g.kind === 'court') {
      const cx = g.x + g.w / 2;
      const cz = g.y + g.h / 2;
      const line = (w: number, d: number, x: number, z: number) => paint.box(0xfffbeb, w, 0.01, d, x, 0.045, z);
      line(g.w - 0.6, 0.07, cx, g.y + 0.3);
      line(g.w - 0.6, 0.07, cx, g.y + g.h - 0.3);
      line(0.07, g.h - 0.6, g.x + 0.3, cz);
      line(0.07, g.h - 0.6, g.x + g.w - 0.3, cz);
      line(0.07, g.h - 0.6, cx, cz);
      paint.add(new THREE.RingGeometry(1.13, 1.2, 32), 0xfffbeb, cx, 0.05, cz, 0, 1, -Math.PI / 2);
    }
    if (g.kind === 'track') {
      for (const k of [0.12, 0.62, 1.12]) {
        const [w, h] = [g.w - k * 2, g.h - k * 2];
        for (const z of [g.y + k, g.y + g.h - k]) paint.box(0xfffbeb, w, 0.01, 0.06, g.x + g.w / 2, 0.055, z);
        for (const x of [g.x + k, g.x + g.w - k]) paint.box(0xfffbeb, 0.06, 0.01, h, x, 0.055, g.y + g.h / 2);
      }
    }
    if (g.kind === 'grass') {
      const cx = g.x + g.w / 2;
      const cz = g.y + g.h / 2;
      paint.box(0xffffff, 0.08, 0.01, g.h - 0.4, cx, 0.06, cz).add(new THREE.RingGeometry(1.2, 1.28, 32), 0xffffff, cx, 0.065, cz, 0, 1, -Math.PI / 2);
    }
    if (g.kind === 'water') {
      paint.box(0x7d5b38, g.w + 0.3, 0.22, 0.3, g.x + g.w / 2, 0.1, g.y).box(0x7d5b38, g.w + 0.3, 0.22, 0.3, g.x + g.w / 2, 0.1, g.y + g.h)
        .box(0x7d5b38, 0.3, 0.22, g.h, g.x, 0.1, g.y + g.h / 2).box(0x7d5b38, 0.3, 0.22, g.h, g.x + g.w, 0.1, g.y + g.h / 2);
    }
  }
  if (!paint.empty) root.add(paint.mesh(LIT, false));

  // Batched per block of the map, so what is behind the camera is skipped
  const chunks = new Map<string, Batch>();
  const chunk = (x: number, y: number) => {
    const key = `${Math.floor(x / 16)},${Math.floor(y / 16)}`;
    let b = chunks.get(key);
    if (!b) chunks.set(key, (b = new Batch()));
    return b;
  };

  for (const b of map.buildings) buildHouse(b, chunk(b.x + b.w / 2, b.y + b.h / 2), root, rooms);

  for (const f of map.fences) {
    const horizontal = f.y1 === f.y2;
    const len = horizontal ? f.x2 - f.x1 : f.y2 - f.y1;
    if (f.style === 'wall') {
      for (let a = 0; a < len; a += 4) {
        const l = Math.min(4, len - a);
        const x = f.x1 + a + l / 2;
        const b = chunk(x, f.y1);
        b.box(0xf3e3c3, l, f.height, 0.22, x, f.height / 2, f.y1).box(0xb9502f, l, 0.12, 0.36, x, f.height + 0.05, f.y1).box(0x9a6b45, 0.32, f.height + 0.25, 0.36, f.x1 + a, (f.height + 0.25) / 2, f.y1);
      }
    } else {
      const b = chunk(f.x1, f.y1);
      for (let a = 0; a <= len; a += 0.42) b.box(0xfffbeb, 0.11, f.height, 0.11, horizontal ? f.x1 + a : f.x1, f.height / 2, horizontal ? f.y1 : f.y1 + a);
      for (const y of [0.25, 0.52]) b.box(0xfffbeb, horizontal ? len : 0.06, 0.07, horizontal ? 0.06 : len, (f.x1 + f.x2) / 2, y, (f.y1 + f.y2) / 2);
    }
  }

  const shelves: { key: keyof ShelfStock; mesh: THREE.InstancedMesh; slots: number }[] = [];
  let flag: THREE.Mesh | null = null;
  for (const p of map.props) {
    if (p.needs) continue;
    chunk(p.x, p.y).append(propModel(p), p.x, 0, p.y, TURN[p.turn ?? 0]);
    if (p.kind === 'shelf' && p.stockKey) {
      const s = stockedShelf(p);
      s.mesh.position.set(p.x, 0, p.y);
      s.mesh.rotation.y = TURN[p.turn ?? 0];
      root.add(s.mesh);
      // Bu Ijah minds her own stock; only the co-op's shelves follow the save
      if (p.y < 12) shelves.push({ key: p.stockKey, ...s });
    }
    if (p.kind === 'flagpole') {
      // unshared corners, so red meets white in a line and not a blur
      const geo = new THREE.PlaneGeometry(1.35, 0.9, 12, 2).toNonIndexed();
      const colors: number[] = [];
      const pos = geo.attributes.position;
      const red = new THREE.Color(0xdc2626);
      const white = new THREE.Color(0xffffff);
      for (let i = 0; i < pos.count; i += 3) {
        const top = pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2) > 0;
        for (let k = 0; k < 3; k++) (top ? red : white).toArray(colors, (i + k) * 3);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      flag = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      flag.position.set(p.x + 0.72, 4.75, p.y);
      root.add(flag);
    }
  }
  for (const b of chunks.values()) if (!b.empty) root.add(b.mesh());

  for (const s of map.signs) {
    const board = sign(s.text, s.bg, 0.52);
    const w = (board.geometry as THREE.PlaneGeometry).parameters.width;
    const g = new THREE.Group();
    if (s.y === 23.3) board.scale.y = 1 / 1.75;
    board.position.set(0, 2.2, 0.05);
    const back = board.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.05;
    g.add(board, back);
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) {
      const post = new THREE.Mesh(BOX, colorMat(0x7a4a26));
      post.scale.set(0.09, 2.3, 0.09);
      post.position.set(x, 1.15, 0);
      g.add(post);
    }
    // the school gate spans the path, high enough to walk and look under
    if (s.y === 23.3) g.scale.y = 1.75;
    g.position.set(s.x, 0, s.y);
    root.add(g);
  }

  const bulbMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffb347, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Group();
  for (const p of map.props) {
    if (p.kind !== 'lamp') continue;
    const bulb = new THREE.Sprite(bulbMat);
    bulb.scale.setScalar(1.9);
    bulb.position.set(p.x, 3.05, p.y);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(p.x, 0.12, p.y);
    glow.add(bulb, pool);
  }
  glow.visible = false;
  root.add(glow);

  const DRY = new THREE.Color(0xffffff);
  const SOAKED = new THREE.Color(0x8f959f);
  let fitted: THREE.Mesh[] = [];

  return {
    root,
    setFittings: (f) => {
      for (const m of fitted) {
        m.removeFromParent();
        m.geometry.dispose();
      }
      fitted = [];
      const inside = new Batch();
      for (const p of map.props) {
        if (!p.needs || !isFitted(p, f)) continue;
        if (p.kind !== 'bunting') {
          inside.append(propModel(p), p.x, 0, p.y, TURN[p.turn ?? 0]);
          continue;
        }
        // Hung on the front wall, so it goes when that wall does
        const m = new Batch().append(propModel(p), p.x, 0, p.y).mesh();
        const shop = rooms.find((r) => p.x > r.x0 && p.x < r.x1 && p.y > r.z1 && p.y < r.z1 + 1.5);
        (shop?.walls.find((w) => w.side === 's')?.group ?? root).add(m);
        fitted.push(m);
      }
      if (!inside.empty) {
        const m = inside.mesh();
        root.add(m);
        fitted.push(m);
      }
    },
    setWet: (amount, sky) => {
      for (const m of outdoors) m.color.copy(DRY).lerp(SOAKED, amount);
      puddles.visible = amount > 0.03;
      puddles.material.opacity = amount * 0.6;
      puddles.material.color.copy(sky).lerp(DRY, 0.12);
    },
    setNight: (amount) => {
      glow.visible = amount > 0.02;
      bulbMat.opacity = amount;
      poolMat.opacity = amount * 0.55;
    },
    rooms,
    flag,
    setStock: (stock, capacity) => {
      for (const s of shelves) {
        const share = Math.max(0, Math.min(1, stock[s.key] / Math.max(1, capacity)));
        // anything left on the shelf shows as at least one item
        s.mesh.count = share > 0 ? Math.max(1, Math.round(share * s.slots)) : 0;
      }
    },
  };
}

export const toUnits = (px: number) => px / TILE_SIZE;
