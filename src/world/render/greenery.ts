import * as THREE from 'three';
import { WorldMap } from '../mapData';
import { propFootprint } from '../collision';
import { FINE } from './kit';

const wind = { value: 0 };
/** Moves every blade of grass on. */
export const blow = (time: number) => {
  wind.value = time;
};

/** Bends each plant from its root, a little out of step with its neighbours. */
function swaying(material: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = `uniform float uWind;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float gust = sin(uWind * 1.7 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.8);
        transformed.x += gust * position.y * position.y * 0.9;
        transformed.z += cos(uWind * 1.3 + instanceMatrix[3].x) * position.y * position.y * 0.5;
      #endif`
    );
  };
  material.customProgramCacheKey = () => 'sway';
  return material;
}

/** Five tapering blades. Normals point up, so they light like the lawn. */
function tuft(): THREE.BufferGeometry {
  const at: number[] = [];
  const shade: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const r = i ? 0.055 : 0;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const [sx, sz] = [Math.cos(a + 1.5) * 0.022, Math.sin(a + 1.5) * 0.022];
    const h = 0.17 + ((i * 7) % 4) * 0.025;
    at.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + Math.cos(a) * 0.07, h, z + Math.sin(a) * 0.07);
    shade.push(0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 1.12, 1.12, 1.12);
  }
  return petals(at, shade);
}

/** A stem with a round head, tinted by the instance. */
function flower(): THREE.BufferGeometry {
  const at: number[] = [-0.008, 0, 0, 0.008, 0, 0, 0, 0.19, 0];
  const shade: number[] = [0.3, 0.6, 0.25, 0.3, 0.6, 0.25, 0.3, 0.6, 0.25];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = ((i + 1) / 6) * Math.PI * 2;
    at.push(0, 0.215, 0, Math.cos(b) * 0.05, 0.2, Math.sin(b) * 0.05, Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05);
    shade.push(1.2, 1.1, 0.7, 1, 1, 1, 1, 1, 1);
  }
  return petals(at, shade);
}

function petals(at: number[], shade: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

const noise = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.3) * 43758.5453) % 1;
const BLOCK = 12;

/** Grass and flowers wherever the lawn shows, in blocks the camera can skip. */
export function plantLawn(map: WorldMap): THREE.Group {
  const group = new THREE.Group();
  const paved = [
    ...map.grounds.map((g) => ({ x0: g.x, y0: g.y, x1: g.x + g.w, y1: g.y + g.h })),
    ...map.buildings.map((b) => ({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h })),
    ...map.props.flatMap((p) => {
      const f = propFootprint(p);
      return f ? [{ x0: p.x - f.w / 2, y0: p.y - f.d / 2, x1: p.x + f.w / 2, y1: p.y + f.d / 2 }] : [];
    }),
  ];
  const clear = (x: number, y: number) => !paved.some((r) => x > r.x0 - 0.14 && x < r.x1 + 0.14 && y > r.y0 - 0.14 && y < r.y1 + 0.14);
  const blade = tuft();
  const bloom = flower();
  const grassMat = swaying(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const green = [0x7cc24f, 0x6db545, 0x8ed05c, 0x5fa63c].map((c) => new THREE.Color(c));
  const petal = [0xffffff, 0xfde047, 0xf9a8d4, 0xc4b5fd].map((c) => new THREE.Color(c));
  const perTile = FINE ? 3.4 : 1.3;
  let seed = 1;
  for (let by = -1; by * BLOCK < map.rows + BLOCK; by++) {
    for (let bx = -1; bx * BLOCK < map.cols + BLOCK; bx++) {
      const spots: { x: number; y: number; flower: boolean }[] = [];
      for (let i = 0; i < BLOCK * BLOCK * perTile; i++) {
        const x = (bx + noise(seed++)) * BLOCK;
        const y = (by + noise(seed++)) * BLOCK;
        // Thick in some places and thin in others, as lawns are
        const thick = Math.sin(x * 0.7 + 1) * Math.cos(y * 0.6) * 0.5 + 0.62;
        if (noise(seed++) < thick && clear(x, y)) spots.push({ x, y, flower: noise(seed) < 0.05 });
      }
      for (const kind of [false, true]) {
        const mine = spots.filter((s) => s.flower === kind);
        if (!mine.length) continue;
        const mesh = new THREE.InstancedMesh(kind ? bloom : blade, grassMat, mine.length);
        mine.forEach((s, i) => {
          const size = 0.75 + noise(s.x * 9 + s.y) * 0.7;
          m.compose(new THREE.Vector3(s.x, 0, s.y), q.setFromAxisAngle(up, noise(s.x + s.y * 7) * 6.3), new THREE.Vector3(size, size, size));
          mesh.setMatrixAt(i, m);
          const pool = kind ? petal : green;
          mesh.setColorAt(i, pool[Math.floor(noise(s.x * 3 + s.y * 5) * pool.length)]);
        });
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        group.add(mesh);
      }
    }
  }
  return group;
}
