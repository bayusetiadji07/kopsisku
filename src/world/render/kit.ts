import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Collects coloured parts and bakes them into one mesh.
 *
 * The school is thousands of small shapes. Drawn one by one that is thousands
 * of draw calls, which a school laptop cannot keep up with; baked with vertex
 * colours it is a handful.
 */
export class Batch {
  private readonly parts: THREE.BufferGeometry[] = [];

  add(
    geo: THREE.BufferGeometry,
    color: number,
    x = 0,
    y = 0,
    z = 0,
    rotY = 0,
    scale: number | [number, number, number] = 1,
    rotX = 0,
    rotZ = 0
  ): this {
    // Nobody can count the sides of an eye or a table leg
    const widest = typeof scale === 'number' ? scale : Math.max(scale[0], scale[2], geo === SPHERE ? scale[1] : 0);
    if (widest < 0.13) geo = geo === SPHERE ? SMALL_SPHERE : geo === CYL ? SMALL_CYL : geo;
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ')),
        new THREE.Vector3(s[0], s[1], s[2])
      )
    );
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  box(color: number, w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0): this {
    return this.add(BOX, color, x, y, z, rotY, [w, h, d]);
  }

  /** Foliage, shaded from dark undersides to sunlit tops. */
  leaves(color: number, x: number, y: number, z: number, turn: number, r: number | [number, number, number]): this {
    this.add(CLUMP, color, x, y, z, turn, r);
    const g = this.parts[this.parts.length - 1];
    const { position, color: c } = g.attributes;
    const high = typeof r === 'number' ? r : r[1];
    for (let i = 0; i < c.count; i++) {
      const lit = 0.86 + 0.2 * ((position.getY(i) - y) / high);
      c.setXYZ(i, c.getX(i) * lit, c.getY(i) * lit, c.getZ(i) * lit);
    }
    return this;
  }

  /** Copy another batch in, moved and turned as a whole. */
  append(other: Batch, x: number, y: number, z: number, rotY = 0): this {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
    for (const p of other.parts) this.parts.push(p.clone().applyMatrix4(m));
    return this;
  }

  get empty() {
    return this.parts.length === 0;
  }

  mesh(material: THREE.Material = LIT, cast = true, receive = true): THREE.Mesh {
    const geo = mergeGeometries(this.parts)!;
    this.parts.forEach((p) => p.dispose());
    this.parts.length = 0;
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}

/** Rounder shapes and denser grass, except on phones. */
export const FINE =
  typeof window === 'undefined' ||
  !(window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < 700);
const ROUND = FINE ? 22 : 14;

export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const SPHERE = new THREE.SphereGeometry(1, ROUND, FINE ? 15 : 10);
const SMALL_SPHERE = new THREE.SphereGeometry(1, 10, 7);
const SMALL_CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
export const LOWSPHERE = new THREE.IcosahedronGeometry(1, FINE ? 2 : 1);

/** A clump of leaves: a ball with soft lumps, darker underneath. */
const CLUMP = (() => {
  const g = new THREE.IcosahedronGeometry(1, FINE ? 3 : 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const lump = (d: THREE.Vector3) => 1 + 0.075 * Math.sin(d.x * 7 + 1) * Math.sin(d.y * 6 + d.z * 5) + 0.05 * Math.sin(d.z * 11 + d.x * 4) * Math.cos(d.y * 9);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    v.multiplyScalar(lump(v));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
})();
export const CYL = new THREE.CylinderGeometry(1, 1, 1, ROUND);
export const CONE = new THREE.ConeGeometry(1, 1, ROUND);
export const rounded = (w: number, h: number, d: number, r = 0.06) =>
  new RoundedBoxGeometry(w, h, d, FINE && r > 0.075 ? 3 : r > 0.045 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

export const LIT = new THREE.MeshLambertMaterial({ vertexColors: true });

const plain = new Map<number, THREE.MeshLambertMaterial>();
export function colorMat(color: number): THREE.MeshLambertMaterial {
  let m = plain.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    plain.set(color, m);
  }
  return m;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

function toTexture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A sign painted on a board. Returns a double-readable plane, 1 unit high. */
export function signTexture(text: string, bg: string, fg = '#FFFBEB') {
  const { c, g } = canvas(64, 64);
  const font = '800 60px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 72;
  c.width = w;
  c.height = 104;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, w, 104, 18);
  g.fill();
  g.strokeStyle = 'rgba(255,251,235,0.75)';
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(7, 7, w - 14, 90, 13);
  g.stroke();
  g.font = font;
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, 55);
  return { texture: toTexture(c), aspect: w / 104 };
}

/** Floating label that always faces the camera. */
export function labelSprite(
  text: string,
  { bg = 'rgba(44,30,24,0.86)', fg = '#FFFBF2', height = 0.34 } = {}
): THREE.Sprite {
  const { c, g } = canvas(8, 8);
  const font = '700 40px "Plus Jakarta Sans", sans-serif';
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width) + 40;
  c.height = 64;
  g.font = font;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, c.width, 64, 20);
  g.fill();
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, 34);
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: toTexture(c), transparent: true, depthWrite: false })
  );
  s.scale.set((height * c.width) / 64, height, 1);
  s.renderOrder = 5;
  return s;
}

export function disposeSprite(s: THREE.Sprite) {
  s.material.map?.dispose();
  s.material.dispose();
}

type Painter = (g: CanvasRenderingContext2D, s: number) => void;
const speckle = (g: CanvasRenderingContext2D, s: number, colors: string[], n: number, size: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i % colors.length];
    // fixed pseudo-random spread, so the ground looks the same every visit
    const x = (Math.sin(i * 127.1) * 43758.5453) % 1;
    const y = (Math.sin(i * 311.7) * 24634.6345) % 1;
    const u = (size * s) / 256;
    g.beginPath();
    g.ellipse(Math.abs(x) * s, Math.abs(y) * s, u * 0.6, u * 0.8, i, 0, Math.PI * 2);
    g.fill();
  }
};

/** Soft round light, brightest in the middle. */
export function glowTexture(): THREE.CanvasTexture {
  const { c, g } = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** One pool with an uneven edge and a brighter rim where the sky catches it. */
export function puddleTexture(): THREE.CanvasTexture {
  const { c, g } = canvas(128, 128);
  const outline = (grow: number) => {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r = (44 + Math.sin(a * 2 + 0.6) * 9 + Math.sin(a * 3 + 2) * 5 + Math.sin(a * 5) * 2) * grow;
      g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.fill();
  };
  g.filter = 'blur(1.2px)';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  outline(1);
  g.globalCompositeOperation = 'destination-out';
  g.filter = 'blur(5px)';
  g.fillStyle = 'rgba(0,0,0,0.3)';
  outline(0.8);
  return toTexture(c);
}

const PAINT: Record<string, { tiles: number; paint: Painter }> = {
  grass: {
    tiles: 8,
    paint: (g, s) => {
      g.fillStyle = '#7dbd58';
      g.fillRect(0, 0, s, s);
      // Broad soft patches first, wrapped so the repeat has no seam
      for (let i = 0; i < 26; i++) {
        const x = (Math.abs(Math.sin(i * 12.9) * 4375.8) % 1) * s;
        const y = (Math.abs(Math.sin(i * 78.2) * 2463.4) % 1) * s;
        const r = s * (0.12 + (i % 5) * 0.03);
        const tone = i % 2 ? '148,206,108' : '104,168,70';
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
          const soft = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          soft.addColorStop(0, `rgba(${tone},0.42)`);
          soft.addColorStop(1, `rgba(${tone},0)`);
          g.fillStyle = soft;
          g.fillRect(0, 0, s, s);
        }
      }
      g.lineWidth = s / 340;
      const tones = ['rgba(92,152,60,0.5)', 'rgba(160,216,118,0.5)', 'rgba(112,176,76,0.6)'];
      for (let i = 0; i < 2600; i++) {
        const x = (Math.abs(Math.sin(i * 127.1) * 43758.5) % 1) * s;
        const y = (Math.abs(Math.sin(i * 311.7) * 24634.6) % 1) * s;
        g.strokeStyle = tones[i % 3];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ((i % 5) - 2) * (s / 260), y - s / 90);
        g.stroke();
      }
    },
  },
  paving: {
    tiles: 2,
    paint: (g, s) => {
      g.fillStyle = '#d9cdb6';
      g.fillRect(0, 0, s, s);
      const n = 4;
      const u = s / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          g.fillStyle = (x + y) % 2 ? '#e6dcc8' : '#e0d4bd';
          g.beginPath();
          g.roundRect(x * u + u * 0.02, y * u + u * 0.02, u * 0.96, u * 0.96, u * 0.06);
          g.fill();
        }
    },
  },
  court: {
    tiles: 4,
    paint: (g, s) => {
      g.fillStyle = '#c9743f';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#c26d39', '#d07c47'], 700, 2);
    },
  },
  track: {
    tiles: 4,
    paint: (g, s) => {
      g.fillStyle = '#b4472f';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#a83f29', '#bf5138'], 800, 2);
    },
  },
  road: {
    tiles: 4,
    paint: (g, s) => {
      g.fillStyle = '#565a63';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#4f535c', '#60646d', '#6a6e77'], 900, 2);
    },
  },
  soil: {
    tiles: 2,
    paint: (g, s) => {
      g.fillStyle = '#8a5f3e';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#7d5536', '#966a47'], 500, 4);
    },
  },
  sand: {
    tiles: 4,
    paint: (g, s) => {
      g.fillStyle = '#dcc08f';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#d3b682', '#e6cc9f'], 700, 3);
    },
  },
  water: {
    tiles: 4,
    paint: (g, s) => {
      g.fillStyle = '#7fb8a4';
      g.fillRect(0, 0, s, s);
      g.fillStyle = '#5c9a3c';
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 10; x++) {
          const [cx, cy] = [(x + 0.5) * (s / 10), (y + 0.6) * (s / 8)];
          for (let k = -2; k <= 2; k++) {
            g.beginPath();
            g.ellipse(cx + k * s * 0.007, cy - s * 0.018, s * 0.005, s * 0.03, k * 0.28, 0, Math.PI * 2);
            g.fill();
          }
        }
    },
  },
  wood: {
    tiles: 2,
    paint: (g, s) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        g.fillStyle = ['#c8935c', '#c08a53', '#cf9b65'][i % 3];
        g.fillRect(0, (i * s) / n, s, s / n - 2);
        g.fillStyle = 'rgba(90,55,25,0.35)';
        g.fillRect(((i * 97) % s), (i * s) / n, 2, s / n);
      }
    },
  },
  tile: {
    tiles: 2,
    paint: (g, s) => {
      g.fillStyle = '#cfe3dd';
      g.fillRect(0, 0, s, s);
      const u = s / 4;
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 ? '#f7f3e8' : '#dcefe9';
          g.fillRect(x * u + 1, y * u + 1, u - 2, u - 2);
        }
    },
  },
  terrazzo: {
    tiles: 2,
    paint: (g, s) => {
      g.fillStyle = '#f0e2cb';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#d9a066', '#b98b6d', '#fff8ea', '#c7b299'], 380, 5);
    },
  },
  concrete: {
    tiles: 3,
    paint: (g, s) => {
      g.fillStyle = '#c4c3bd';
      g.fillRect(0, 0, s, s);
      speckle(g, s, ['#bab9b3', '#cecdc7'], 600, 4);
      g.strokeStyle = 'rgba(110,110,105,0.4)';
      g.lineWidth = 2;
      g.strokeRect(0, 0, s, s);
    },
  },
};

const grounds = new Map<string, HTMLCanvasElement>();
/** A repeating ground surface sized in tiles. */
export function groundMaterial(kind: string, w: number, h: number): THREE.MeshLambertMaterial {
  const { tiles, paint } = PAINT[kind];
  let c = grounds.get(kind);
  if (!c) {
    const size = FINE ? 512 : 256;
    const made = canvas(size, size);
    paint(made.g, size);
    c = made.c;
    grounds.set(kind, c);
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / tiles, h / tiles);
  return new THREE.MeshLambertMaterial({ map: t });
}

/** Free what a finished world owned, leaving the shared kit alone. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (o instanceof THREE.Sprite) return disposeSprite(o);
    if (!(o instanceof THREE.Mesh)) return;
    if (!SHARED.has(o.geometry)) o.geometry.dispose();
    if (o instanceof THREE.InstancedMesh) o.dispose();
    for (const m of [o.material].flat() as (THREE.Material & { map?: THREE.Texture | null; color?: THREE.Color })[]) {
      if (m === LIT || m === footMat || (m.color && plain.get(m.color.getHex()) === m)) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
}
const DISC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const SHARED = new Set<THREE.BufferGeometry>([BOX, SPHERE, LOWSPHERE, CYL, CONE, DISC]);

/** The soft dark patch under anything that stands on the ground. */
let footMat: THREE.MeshBasicMaterial | null = null;
export function footShadow(size: number): THREE.Mesh {
  footMat ??= new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x1a1424, transparent: true, opacity: 0.5, depthWrite: false });
  const m = new THREE.Mesh(DISC, footMat);
  m.scale.set(size, 1, size);
  m.position.y = 0.075;
  return m;
}
