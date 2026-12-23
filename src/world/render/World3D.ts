import * as THREE from 'three';
import { TimePhase } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { Solid, collectSolids, segmentEnters } from '../collision';
import { TILE_SIZE, roofOver } from '../mapData';
import { Point } from '../navGrid';
import { QueueMood, WorldBridge, WorldCallbacks, WorldSim } from '../simulation';
import { isRain } from '../../utils/weather';
import { BuiltWorld, buildWorld } from './buildWorld';
import { Critter, Figure, makeNpc, makePlayer } from './characters';
import { blow } from './greenery';
import { Rain, SKY_LOOK } from './weather3d';
import { Batch, CONE, CYL, FINE, SPHERE, colorMat, disposeSprite, disposeTree, labelSprite, rounded, LIT } from './kit';

interface Mood {
  sky: number;
  horizon: number;
  sun: number;
  sunPower: number;
  ambient: number;
  ground: number;
  ambientPower: number;
  /** Where the sun hangs, relative to the player. */
  from: [number, number, number];
}

const LIGHT: Record<TimePhase, Mood> = {
  PAGI: { sky: 0x8ecdf0, horizon: 0xfdebcf, sun: 0xffe2b0, sunPower: 2.5, ambient: 0xdcefff, ground: 0xb9a878, ambientPower: 1.7, from: [16, 15, 9] },
  ISTIRAHAT: { sky: 0x62b8ee, horizon: 0xdff3fb, sun: 0xfff6e0, sunPower: 2.05, ambient: 0xe6f4ff, ground: 0xb8b488, ambientPower: 1.55, from: [7, 21, 9] },
  SIANG: { sky: 0x58aee8, horizon: 0xe6f1ee, sun: 0xfff2d2, sunPower: 2.15, ambient: 0xe6f1fb, ground: 0xbcae80, ambientPower: 1.5, from: [-8, 20, 9] },
  SUBUH: { sky: 0x4a5f9c, horizon: 0xf2b8a0, sun: 0xffc9a3, sunPower: 0.9, ambient: 0xb9c6ee, ground: 0x7d7a86, ambientPower: 1.5, from: [18, 9, 8] },
  MALAM: { sky: 0x0e1738, horizon: 0x2c3a6b, sun: 0xaabfff, sunPower: 0.75, ambient: 0x8ea4e0, ground: 0x4a4f6e, ambientPower: 1.35, from: [-9, 18, 10] },
  PULANG: { sky: 0xf0a468, horizon: 0xffdca8, sun: 0xffb066, sunPower: 2.5, ambient: 0xffe9d8, ground: 0xc0a080, ambientPower: 1.8, from: [-17, 11, 8] },
};

const NIGHT: Partial<Record<TimePhase, number>> = { SUBUH: 0.55, MALAM: 1 };

const CLOUDED = new THREE.Color();
const HAZE = new THREE.Color(0xfff0c4);

const MOOD_TEXT: Record<QueueMood, string> = { happy: '😊', waiting: '⏳', impatient: '😠' };

interface Actor {
  id: string;
  figure: Figure | Critter;
  label: THREE.Sprite;
  moods: Record<QueueMood, THREE.Sprite> | null;
  /** Float over someone with a story to go on with, or a favour to ask. */
  asks: { tellers: THREE.Sprite; askers: THREE.Sprite } | null;
}

interface Particle {
  mesh: THREE.Object3D;
  v: THREE.Vector3;
  life: number;
  spin: number;
  floor: number;
  fade?: THREE.Sprite;
}

const lerpAngle = (a: number, b: number, t: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

/** Draws the simulation, and turns keys, drags and taps into its input. */
export class World3D {
  readonly sim: WorldSim;
  readonly renderer: THREE.WebGLRenderer;
  firstPerson = false;
  /** Radians round the player; 0 puts the camera to the south. */
  yaw = 0;
  pitch = 0.6;
  private distance = 8.5;
  private shownDistance = 8.5;

  private readonly host: HTMLElement;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);
  private readonly sun = new THREE.DirectionalLight(0xffffff, 2.5);
  private readonly hemi = new THREE.HemisphereLight(0xffffff, 0xb0a070, 1.6);
  private readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly clouds = new THREE.Group();
  private readonly stars: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  /** Keeps the player readable after dark, like a room light or a torch. */
  private readonly nearLight = new THREE.PointLight(0xffd9a0, 0, 11, 1.4);
  private night = 0;
  private readonly rain = new Rain();
  /** 0 clear, 1 fully overcast. */
  private grey = 0;
  private heat = 0;
  private wet = 0;
  private readonly player: Figure;
  private readonly marker = new THREE.Group();
  /** Chevrons on the ground, running along the way to the quest. */
  private readonly trail: THREE.Mesh[] = [];
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private world: BuiltWorld | null = null;
  private actors: Actor[] = [];
  private particles: Particle[] = [];
  private walls: Solid[] = [];
  private raf = 0;
  private last = 0;
  private time = 0;
  private frames = 0;
  private slow = { time: 0, frames: 0, step: 0 };
  private pixelRatio: number;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private wantsAction = false;
  private pointers = new Map<number, { x: number; y: number; moved: number }>();
  private pinch = 0;
  private routeTimer = 0;
  private route: Point[] | null = null;
  private lightReady = false;
  private readonly tidy: (() => void)[] = [];
  private readonly look = new THREE.Vector3();

  constructor(host: HTMLElement, bridge: WorldBridge, callbacks: WorldCallbacks) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, FINE ? 2 : 1.75);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const el = this.renderer.domElement;
    el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    host.appendChild(el);

    this.scene.fog = new THREE.Fog(0xffffff, 34, 88);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(bridge.displayDevice === 'mobile' ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -19;
    sc.right = sc.top = 19;
    sc.near = 1;
    sc.far = 60;
    this.sun.shadow.radius = 2.6;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target, this.hemi);

    const domeGeo = new THREE.SphereGeometry(140, 32, 24);
    domeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(domeGeo.attributes.position.count * 3), 3));
    this.dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.dome.renderOrder = -1;
    this.scene.add(this.dome, this.clouds);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 9; i++) {
      const b = new Batch();
      for (let k = 0; k < 5; k++) b.add(SPHERE, 0xffffff, (k - 2) * 2.3, Math.sin(k * 2.2 + i) * 0.6, 0, 0, [2.4, 1.1 + ((k + i) % 3) * 0.3, 1.6]);
      const c = b.mesh(cloudMat, false, false);
      const a = (i / 9) * Math.PI * 2;
      c.position.set(Math.cos(a) * 85, 30 + (i % 3) * 7, Math.sin(a) * 85);
      c.rotation.y = -a + Math.PI / 2;
      this.clouds.add(c);
    }

    const starAt: number[] = [];
    for (let i = 0; i < 260; i++) {
      const a = i * 2.39996;
      const h = 0.12 + ((i * 37) % 100) / 115;
      const r = Math.sqrt(1 - h * h) * 130;
      starAt.push(Math.cos(a) * r, h * 130, Math.sin(a) * r);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starAt, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    this.stars.visible = false;
    this.scene.add(this.stars, this.nearLight, this.rain.group);

    this.player = makePlayer(bridge.uniform, bridge.gender);
    this.scene.add(this.player.group);

    const gem = new Batch().add(CONE, 0xfbbf24, 0, -0.17, 0, 0, [0.22, 0.34, 0.22], Math.PI).add(CONE, 0xfcd34d, 0, 0.12, 0, 0, [0.22, 0.24, 0.22]);
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    this.marker.add(gem.mesh(glow, false, false));
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 32), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2;
    this.marker.add(halo);
    this.scene.add(this.marker);

    const tip = new THREE.Shape([new THREE.Vector2(0, 0.24), new THREE.Vector2(-0.24, -0.08), new THREE.Vector2(-0.24, -0.24), new THREE.Vector2(0, 0.06), new THREE.Vector2(0.24, -0.24), new THREE.Vector2(0.24, -0.08)]);
    const chevron = new THREE.ShapeGeometry(tip);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(chevron, new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, depthWrite: false }));
      this.trail.push(m);
      this.scene.add(m);
    }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2;
    this.scene.add(this.ring);

    this.sim = new WorldSim(bridge, callbacks);
    this.listen(el);
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  sync(bridge: WorldBridge) {
    const before = JSON.stringify(this.sim.bridge.fittings);
    this.sim.sync(bridge);
    this.world?.setStock(bridge.stock, bridge.shelfCapacity);
    if (before !== JSON.stringify(bridge.fittings)) this.world?.setFittings(bridge.fittings);
    if (bridge.paused) this.letGo();
  }

  setJoystick(x: number, y: number) {
    this.stick = { x, y };
  }

  pressAction() {
    this.wantsAction = true;
  }

  /** Through the player's eyes, except while there is something to watch. */
  private get eyes() {
    return this.firstPerson && !this.sim.act;
  }

  toggleView(): boolean {
    this.firstPerson = !this.firstPerson;
    this.pitch = this.firstPerson ? 0.05 : 0.6;
    return this.firstPerson;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.tidy.forEach((f) => f());
    soundFX.setRain(0);
    disposeTree(this.scene);
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  /* ---------- input ---------- */

  private letGo() {
    this.keys.clear();
    this.wantsAction = false;
    this.pointers.clear();
  }

  private listen(el: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, type: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(type, f as EventListener, o);
      this.tidy.push(() => t.removeEventListener(type, f as EventListener, o));
    };
    on(window, 'keydown', (e) => {
      if (this.sim.bridge.paused || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('input, textarea, select')) return;
      const k = e.code;
      if (/^(Key[WASDQR]|Arrow\w+|Shift\w+)$/.test(k)) {
        this.keys.add(k);
        if (k.startsWith('Arrow')) e.preventDefault();
      } else if ((k === 'KeyE' || k === 'Space' || k === 'Enter') && !e.repeat) {
        // A HUD button keeps focus after a click, and Space would press it again
        if (k !== 'KeyE') e.preventDefault();
        this.wantsAction = true;
      } else if (k === 'KeyV' && !e.repeat) {
        this.toggleView();
      }
    });
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => this.letGo());
    on(el, 'pointerdown', (e) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
      el.setPointerCapture(e.pointerId);
      this.pinch = 0;
    });
    on(el, 'pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      p.moved += Math.hypot(dx, dy);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) this.zoom((this.pinch - d) * 0.025);
        this.pinch = d;
        return;
      }
      if (p.moved < 8) return;
      this.yaw -= dx * 0.0062;
      this.tilt(dy * 0.0045);
    });
    const up = (e: PointerEvent) => {
      const p = this.pointers.get(e.pointerId);
      const alone = this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
      if (p && alone && p.moved < 8 && e.type === 'pointerup') this.tap(e.clientX, e.clientY);
    };
    on(el, 'pointerup', up);
    on(el, 'pointercancel', up);
    on(el, 'wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.sign(e.deltaY) * 0.9);
    }, { passive: false });
    on(el, 'contextmenu', (e) => e.preventDefault());
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.host);
    this.tidy.push(() => ro.disconnect());
  }

  private zoom(by: number) {
    if (!this.firstPerson) this.distance = Math.max(3.5, Math.min(15, this.distance + by));
  }

  private tilt(by: number) {
    this.pitch = this.firstPerson
      ? Math.max(-0.6, Math.min(0.9, this.pitch + by))
      : Math.max(0.22, Math.min(1.25, this.pitch + by));
  }

  /** People and stations first, by how close they look; then the ground. */
  private tap(clientX: number, clientY: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector3();
    let hit: Point | null = null;
    let best = 46;
    const consider = (p: Point, height: number) => {
      v.set(p.x / TILE_SIZE, height, p.y / TILE_SIZE).project(this.camera);
      if (v.z > 1) return;
      const d = Math.hypot(((v.x + 1) / 2) * r.width + r.left - clientX, ((1 - v.y) / 2) * r.height + r.top - clientY);
      if (d < best) {
        best = d;
        hit = { x: p.x, y: p.y };
      }
    };
    for (const n of this.sim.npcs) if (!n.absent && (n.spawn.interactId || n.atCounter)) consider(n, 0.9);
    for (const s of this.sim.map.stations) consider({ x: s.x * TILE_SIZE, y: s.y * TILE_SIZE }, 0.8);
    if (!hit) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
      const g = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v);
      if (!g || g.distanceTo(this.camera.position) > 60) return;
      hit = { x: g.x * TILE_SIZE, y: g.z * TILE_SIZE };
    }
    this.sim.tapAt(hit.x, hit.y);
  }

  private resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Portrait phones would otherwise see a sliver of the world
    this.camera.fov = w < h ? 68 : 55;
    this.camera.updateProjectionMatrix();
  }

  /* ---------- world ---------- */

  private enterMap() {
    if (this.world) {
      this.scene.remove(this.world.root);
      disposeTree(this.world.root);
    }
    for (const a of this.actors) {
      this.scene.remove(a.figure.group, a.label);
      disposeTree(a.figure.group);
      disposeSprite(a.label);
      if (a.moods) for (const s of Object.values(a.moods)) {
        this.scene.remove(s);
        disposeSprite(s);
      }
      for (const s of Object.values(a.asks ?? {})) {
        this.scene.remove(s);
        disposeSprite(s);
      }
    }
    const { sim } = this;
    this.world = buildWorld(sim.map);
    this.world.setStock(sim.bridge.stock, sim.bridge.shelfCapacity);
    this.world.setFittings(sim.bridge.fittings);
    this.world.root.traverse((o) => {
      if (o === this.world!.flag) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    this.scene.add(this.world.root);
    this.walls = collectSolids(sim.map).filter((s) => s.wall && s.height > 2);
    this.actors = sim.npcs.map((n) => {
      const figure = makeNpc(n.spawn);
      const label = labelSprite(n.spawn.name);
      this.scene.add(figure.group, label);
      let moods: Actor['moods'] = null;
      if (n.queueIndex >= 0) {
        moods = {} as Record<QueueMood, THREE.Sprite>;
        for (const m of Object.keys(MOOD_TEXT) as QueueMood[]) {
          const s = labelSprite(MOOD_TEXT[m], { bg: 'rgba(255,251,242,0.95)', height: 0.46 });
          s.visible = false;
          moods[m] = s;
          this.scene.add(s);
        }
      }
      const asks = n.spawn.interactId
        ? {
            tellers: labelSprite('! Cerita', { bg: 'rgba(15,118,110,0.96)', fg: '#FFFFFF', height: 0.4 }),
            askers: labelSprite('! Misi bonus', { bg: 'rgba(251,191,36,0.96)', fg: '#2C1E18', height: 0.4 }),
          }
        : null;
      for (const s of Object.values(asks ?? {})) {
        s.visible = false;
        this.scene.add(s);
      }
      return { id: n.spawn.id, figure, label, moods, asks };
    });
    // Face into the map from whichever way the player came in
    this.world.setNight(this.night);
    this.faceIn();
  }

  private faceIn() {
    const { sim } = this;
    const p = sim.player;
    p.heading = sim.map.id === 'wholesale' ? Math.PI / 2 : p.x > 56 * TILE_SIZE ? -Math.PI / 2 : Math.PI;
    this.yaw = p.heading + Math.PI;
    this.shownDistance = this.distance;
    this.route = null;
    this.routeTimer = 0;
    this.look.set(p.x / TILE_SIZE, 1.25, p.y / TILE_SIZE);
  }

  private say(text: string, x: number, y: number, bg: string) {
    const s = labelSprite(text, { bg, height: 0.42 });
    s.position.set(x / TILE_SIZE, 2.1, y / TILE_SIZE);
    this.scene.add(s);
    this.particles.push({ mesh: s, v: new THREE.Vector3(0, 0.7, 0), life: 1.8, spin: 0, floor: -1, fade: s });
  }

  private playEvents() {
    const { sim } = this;
    for (const e of sim.events.splice(0)) {
      if (e.type === 'map') this.enterMap();
      else if (e.type === 'warp') this.faceIn();
      else if (e.type === 'step') soundFX.playFootstep();
      else if (e.type === 'coins') {
        soundFX.playCoin();
        for (let i = 0; i < 18; i++) {
          const m = new THREE.Mesh(CYL, colorMat(0xfbbf24));
          m.scale.set(0.09, 0.025, 0.09);
          m.position.set(sim.player.x / TILE_SIZE, 1.3, sim.player.y / TILE_SIZE);
          this.scene.add(m);
          const a = (i / 18) * Math.PI * 2;
          this.particles.push({ mesh: m, v: new THREE.Vector3(Math.cos(a) * 1.7, 3.4 + (i % 4) * 0.6, Math.sin(a) * 1.7), life: 1.5, spin: 9, floor: 0.06 });
        }
      } else if (e.type === 'served') {
        this.say('Terima kasih!', e.x, e.y, 'rgba(21,128,61,0.95)');
        const near = sim.npcs.findIndex((n) => Math.hypot(n.x - e.x, n.y - e.y) < 2);
        if (near >= 0) this.actors[near]?.figure.celebrate();
      } else if (e.type === 'wrong') this.say('Salah hitung!', e.x, e.y, 'rgba(185,28,28,0.95)');
      else if (e.type === 'walkout') this.say('Kelamaan, aku pergi!', e.x, e.y, 'rgba(154,52,18,0.95)');
      else if (e.type === 'delivery') this.deliver();
    }
  }

  /** Cartons drop outside the co-op, where the shelves are being filled. */
  private deliver() {
    for (let i = 0; i < 5; i++) {
      const box = new Batch().add(rounded(0.62, 0.5, 0.56, 0.03), 0xc68b4f).box(0xf1e0bd, 0.1, 0.51, 0.57, 0, 0, 0).mesh();
      box.position.set(21.8 + (i % 3) * 0.75, 6 + i * 1.3, 11 + Math.floor(i / 3) * 0.7);
      this.scene.add(box);
      this.particles.push({ mesh: box, v: new THREE.Vector3(), life: 14, spin: 0, floor: 0.25 });
    }
    this.say('Stok baru datang!', 22.5 * TILE_SIZE, 11 * TILE_SIZE, 'rgba(15,118,110,0.95)');
  }

  /* ---------- frame ---------- */

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000;
    const { sim } = this;
    // Behind a dialog nothing moves fast, so half the frames will do
    if (sim.bridge.paused && raw < 0.03) return;
    this.last = now;
    const dt = Math.min(0.05, raw);
    this.time += dt;
    this.frames++;
    this.steer(dt);
    if (this.wantsAction) {
      this.wantsAction = false;
      sim.interact();
    }
    // A slow machine should run the world at true speed, only less smoothly
    for (let left = Math.min(raw, 0.25); left > 0; left -= 0.05) sim.update(Math.min(left, 0.05));
    this.playEvents();
    this.placeActors(dt);
    this.actOut(dt);
    this.placeMarks(dt);
    this.moveParticles(dt);
    this.placeCamera(dt);
    this.light(dt);
    this.weather(dt);
    this.renderer.render(this.scene, this.camera);
    if (!sim.bridge.paused) this.adapt(raw);
  };

  private steer(dt: number) {
    const k = this.keys;
    const has = (...c: string[]) => c.some((x) => k.has(x));
    let x = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    let y = (has('KeyS', 'ArrowDown') ? 1 : 0) - (has('KeyW', 'ArrowUp') ? 1 : 0);
    let run = has('ShiftLeft', 'ShiftRight');
    if (!x && !y) {
      ({ x, y } = this.stick);
      run = Math.hypot(x, y) > 0.94;
    }
    if (has('KeyQ')) this.yaw += dt * 2;
    if (has('KeyR')) this.yaw -= dt * 2;
    const dragging = this.pointers.size > 0;
    if (!dragging && !this.sim.bridge.paused) {
      // Swing round behind the player a little, so corners need no dragging
      if (Math.abs(x) > 0.12) this.yaw -= x * dt * (this.firstPerson ? 1.9 : 0.85);
      else if (this.sim.tapGoal) this.yaw = lerpAngle(this.yaw, this.sim.player.heading + Math.PI, Math.min(1, dt * 1.4));
    }
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    this.sim.setMove(c * x + s * y, -s * x + c * y, run);
  }

  private roomAt(x: number, z: number) {
    return this.world?.rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  }

  private placeActors(dt: number) {
    const { sim } = this;
    const p = sim.player;
    const px = p.x / TILE_SIZE;
    const pz = p.y / TILE_SIZE;
    const rainy = isRain(sim.bridge.weather);
    const turn = 1 - Math.exp(-dt * 14);
    this.player.group.position.set(px, 0, pz);
    this.player.group.rotation.y = lerpAngle(this.player.group.rotation.y, p.heading, turn);
    this.player.setUmbrella(rainy && sim.bridge.umbrella && !roofOver(sim.map, p.x, p.y));
    this.player.animate(dt, p.speed, false, sim.act);
    this.player.group.visible = !this.eyes;
    sim.npcs.forEach((n, i) => {
      const a = this.actors[i];
      if (!a) return;
      const x = n.x / TILE_SIZE;
      const z = n.y / TILE_SIZE;
      const far = Math.hypot(x - px, z - pz);
      const g = a.figure.group;
      g.visible = far < 34 && !n.absent;
      a.label.visible = far < 8.5 && !n.absent && n.spawn.name !== '';
      if (g.visible) {
        g.position.set(x, 0, z);
        g.rotation.y = lerpAngle(g.rotation.y, n.heading, turn);
        // Pupils mostly make a run for it; everyone else came prepared
        a.figure.setUmbrella(rainy && !(n.spawn.roams === 'siswa' && i % 3) && !roofOver(sim.map, n.x, n.y));
        // Pak Joko never lets a pupil exercise alone
        const along = a.id === 'pak_joko' && sim.act?.gerak.laku === 'olahraga' ? sim.act : null;
        a.figure.animate(dt, n.speed, n.mood === 'impatient', along);
        a.label.position.set(x, a.figure.height + 0.28 + g.position.y, z);
        // Close to the camera a name would fill the screen, so it stops growing
        const full = (a.label.userData.full ??= a.label.scale.clone()) as THREE.Vector3;
        a.label.scale.copy(full).multiplyScalar(Math.min(1, Math.max(0.3, a.label.position.distanceTo(this.camera.position) / 7)));
      }
      if (a.moods) for (const m of Object.keys(a.moods) as QueueMood[]) {
        const s = a.moods[m];
        s.visible = n.mood === m && far < 18;
        s.position.set(x, a.figure.height + 0.74 + Math.sin(this.time * 3 + i) * 0.04, z);
      }
      if (a.asks) {
        const { interactId } = n.spawn;
        // The quest gem already stands over whoever the arrow leads to
        let free = far < 26 && !n.absent && interactId !== sim.bridge.activeTargetId;
        for (const kind of ['tellers', 'askers'] as const) {
          const s = a.asks[kind];
          s.visible = free && Boolean(sim.bridge[kind]?.includes(interactId!));
          if (!s.visible) continue;
          free = false;
          s.position.set(x, a.figure.height + 0.7 + Math.sin(this.time * 2.4 + i) * 0.05, z);
          const full = (s.userData.full ??= s.scale.clone()) as THREE.Vector3;
          s.scale.copy(full).multiplyScalar(Math.min(1.25, Math.max(0.3, s.position.distanceTo(this.camera.position) / 7)));
        }
      }
    });
    const room = this.roomAt(px, pz);
    const cx = Math.sin(this.yaw);
    const cz = Math.cos(this.yaw);
    for (const r of this.world?.rooms ?? []) {
      const open = r === room && !this.eyes;
      this.fade(r.roof, !open, dt);
      for (const w of r.walls) this.fade(w.group, !open || w.nx * cx + w.nz * cz < 0.3, dt);
    }
    if (this.world?.flag) {
      const pos = this.world.flag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + 0.675;
        pos.setZ(i, Math.sin(this.time * 5 - x * 4) * 0.09 * x);
      }
      pos.needsUpdate = true;
    }
  }

  private splash = 0;

  /** Water from the shower and the watering can, and the odd snore. */
  private actOut(dt: number) {
    const { act, player: p } = this.sim;
    if (!act || act.phase !== 'lakukan' || act.k < 0.6) return;
    const { laku } = act.gerak;
    if (laku !== 'mandi' && laku !== 'siram' && laku !== 'tidur') return;
    this.splash -= dt;
    if (this.splash > 0) return;
    if (laku === 'tidur') {
      this.splash = 1.5;
      this.say('Zzz', p.x, p.y + TILE_SIZE, 'rgba(30,58,138,0.9)');
      return;
    }
    this.splash = 0.035;
    const turn = p.heading + (laku === 'siram' ? Math.sin(act.t * 2) * 0.38 : 0);
    const reach = laku === 'siram' ? 0.78 : -0.12;
    const wide = laku === 'siram' ? 0.12 : 0.3;
    const m = new THREE.Mesh(SPHERE, colorMat(0x7dd3fc));
    m.scale.set(0.024, 0.075, 0.024);
    m.position.set(p.x / TILE_SIZE + Math.sin(turn) * reach + (Math.random() - 0.5) * wide, laku === 'siram' ? 0.86 : 1.72, p.y / TILE_SIZE + Math.cos(turn) * reach + (Math.random() - 0.5) * wide);
    this.scene.add(m);
    const out = laku === 'siram' ? 0.9 : 0;
    this.particles.push({ mesh: m, v: new THREE.Vector3(Math.sin(turn) * out, laku === 'siram' ? 0 : -1.5, Math.cos(turn) * out), life: 0.6, spin: 0, floor: 0.04 });
  }

  /** Roofs and walls melt away rather than blink out. */
  private fade(part: THREE.Group, show: boolean, dt: number) {
    const was = (part.userData.shown as number | undefined) ?? 1;
    const goal = show ? 1 : 0;
    if (was === goal) return;
    const now = Math.abs(goal - was) < 0.03 ? goal : was + (goal - was) * (1 - Math.exp(-dt * 11));
    part.userData.shown = now;
    part.visible = now > 0;
    for (const o of part.children) {
      const m = (o as THREE.Mesh).material as THREE.Material & { map?: THREE.Texture | null };
      // The shared material dresses half the school, so parts using it just switch
      if (m === LIT || m.map) {
        o.visible = now > 0.5;
        continue;
      }
      const clear = now < 1;
      if (m.transparent !== clear) {
        m.transparent = clear;
        m.needsUpdate = true;
      }
      m.opacity = now;
    }
  }

  private weather(dt: number) {
    const { bridge, map } = this.sim;
    const look = SKY_LOOK[bridge.weather];
    const room = this.roomAt(this.look.x, this.look.z);
    this.rain.update(dt, look.rain, this.look.x, this.look.z, map, room);
    // Ground soaks quickly and dries slowly
    const soak = Math.min(1, look.rain * 1.6);
    this.wet += (soak - this.wet) * Math.min(1, dt * (soak > this.wet ? 0.35 : 0.06));
    this.world?.setWet(this.wet, this.horizon);
    blow(this.time * (1 + look.rain));
    soundFX.setRain(bridge.paused ? this.rain.amount * 0.35 : this.rain.amount * (room ? 0.55 : 1));
  }

  private placeMarks(dt: number) {
    const { sim } = this;
    const q = sim.questPoint();
    this.marker.visible = Boolean(q);
    const p = sim.player;
    if (q) {
      const [gem, halo] = this.marker.children;
      this.marker.position.set(q.x / TILE_SIZE, 0, q.y / TILE_SIZE);
      gem.position.y = 2.65 + Math.sin(this.time * 3) * 0.12;
      gem.rotation.y = this.time * 2;
      halo.position.y = 0.09;
      halo.scale.setScalar(1 + Math.sin(this.time * 3) * 0.12);
    }
    this.routeTimer -= dt;
    if (q && this.routeTimer <= 0) {
      this.routeTimer = 0.6;
      this.route = Math.hypot(q.x - p.x, q.y - p.y) > 70 ? sim.grid.findPath(p, q) : null;
    }
    const showTrail = Boolean(q && this.route) && !sim.bridge.paused;
    const stops = [{ x: p.x, y: p.y }, ...(this.route ?? [])];
    this.trail.forEach((m, i) => {
      const flow = (this.time * 0.9) % 1;
      let left = (1.5 + (i + flow) * 1.05) * TILE_SIZE;
      m.visible = false;
      if (!showTrail) return;
      for (let k = 1; k < stops.length; k++) {
        const dx = stops[k].x - stops[k - 1].x;
        const dy = stops[k].y - stops[k - 1].y;
        const len = Math.hypot(dx, dy);
        if (left > len) {
          left -= len;
          continue;
        }
        m.visible = true;
        m.position.set((stops[k - 1].x + (dx / len) * left) / TILE_SIZE, 0.085, (stops[k - 1].y + (dy / len) * left) / TILE_SIZE);
        m.rotation.set(-Math.PI / 2, 0, Math.atan2(dx, dy) + Math.PI);
        const at = (i + flow) / this.trail.length;
        (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(at * Math.PI);
        break;
      }
    });
    const n = sim.nearest;
    this.ring.visible = Boolean(n) && !sim.bridge.paused && !sim.act;
    if (n) this.ring.position.set(n.x / TILE_SIZE, 0.08, n.y / TILE_SIZE);
  }

  private moveParticles(dt: number) {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      if (p.floor >= 0) p.v.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      if (p.floor >= 0 && p.mesh.position.y < p.floor) {
        p.mesh.position.y = p.floor;
        p.v.set(p.v.x * 0.5, Math.abs(p.v.y) > 1 ? -p.v.y * 0.32 : 0, p.v.z * 0.5);
      }
      p.mesh.rotation.x += p.spin * dt;
      if (p.fade) p.fade.material.opacity = Math.min(1, p.life * 1.6);
      if (p.life > 0) return true;
      this.scene.remove(p.mesh);
      disposeTree(p.mesh);
      return false;
    });
  }

  private placeCamera(dt: number) {
    const p = this.sim.player;
    const px = p.x / TILE_SIZE;
    const pz = p.y / TILE_SIZE;
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    const { act } = this.sim;
    const watch = act?.phase === 'lakukan' && act.gerak.di ? act : null;
    if (watch && watch.t < 2 && !this.pointers.size) {
      // Come round to see their face, by whichever side is nearer
      const side = 0.75 * (watch.gerak.di?.sisi ?? (Math.sin(this.yaw - watch.heading) < 0 ? -1 : 1));
      this.yaw = lerpAngle(this.yaw, watch.heading + side, 1 - Math.exp(-dt * 3.2));
    }
    if (this.eyes) {
      this.camera.position.set(px, 1.34, pz);
      this.camera.lookAt(px - s, 1.34 - Math.tan(this.pitch), pz - c);
      return;
    }
    this.look.lerp(new THREE.Vector3(px, watch ? 0.85 : 1.15, pz), 1 - Math.exp(-dt * 13));
    const room = this.roomAt(px, pz);
    // Indoors, look down into the room; its near walls are gone by then
    const pitch = Math.max(this.pitch, room ? (watch ? 0.62 : 0.78) : 0.22);
    const distance = watch ? Math.min(this.distance, 5) : this.distance;
    const flat = Math.cos(pitch) * distance;
    const rise = Math.sin(pitch) * distance;
    const ax = this.look.x * TILE_SIZE;
    const ay = this.look.z * TILE_SIZE;
    const bx = ax + s * flat * TILE_SIZE;
    const by = ay + c * flat * TILE_SIZE;
    let free = 1;
    const test = (b: Solid, height: number) => {
      const t = segmentEnters(ax, ay, bx, by, b, 7);
      if (t !== null && t < free && this.look.y + rise * t < height) free = t;
    };
    if (!room) for (const w of this.walls) test(w, w.height + 0.15);
    for (const b of this.sim.map.buildings) {
      if (room && b.x === room.x0 && b.y === room.z0) continue;
      // Eaves reach past the walls, unless the player is standing under them
      const out = p.x > (b.x - 0.9) * TILE_SIZE && p.x < (b.x + b.w + 0.9) * TILE_SIZE && p.y > (b.y - 0.9) * TILE_SIZE && p.y < (b.y + b.h + 0.9) * TILE_SIZE ? 0 : 0.8;
      const ridge = b.wallHeight + Math.min(2.4, Math.min(b.w, b.h) * 0.26) + 0.5;
      test({ x0: (b.x - out) * TILE_SIZE, y0: (b.y - out) * TILE_SIZE, x1: (b.x + b.w + out) * TILE_SIZE, y1: (b.y + b.h + out) * TILE_SIZE, height: 0, wall: true }, ridge);
    }
    const want = Math.max(1.5, distance * free);
    this.shownDistance += (want - this.shownDistance) * Math.min(1, dt * (want < this.shownDistance ? 16 : 3.5));
    this.camera.position.set(
      this.look.x + s * Math.cos(pitch) * this.shownDistance,
      this.look.y + Math.sin(pitch) * this.shownDistance,
      this.look.z + c * Math.cos(pitch) * this.shownDistance
    );
    this.camera.lookAt(this.look);
  }

  private readonly sky = new THREE.Color();
  private readonly horizon = new THREE.Color();
  private lightFrom = new THREE.Vector3();

  private light(dt: number) {
    const m = LIGHT[this.sim.bridge.timePhase];
    const t = this.lightReady ? Math.min(1, dt * 0.9) : 1;
    this.lightReady = true;
    const c = new THREE.Color();
    const w = SKY_LOOK[this.sim.bridge.weather];
    const slow = t === 1 ? 1 : dt * 0.6;
    this.grey += (w.grey - this.grey) * slow;
    this.heat += (w.heat - this.heat) * slow;
    const { grey, heat } = this;
    /** The same hour under cloud: its own brightness, with the colour gone. */
    const overcast = (hex: number, dim: number) => {
      c.set(hex);
      const l = (c.r * 0.3 + c.g * 0.55 + c.b * 0.15) * dim;
      return c.lerp(CLOUDED.setRGB(l * 0.93, l * 0.99, l * 1.07), grey * 0.88);
    };
    this.sky.lerp(overcast(m.sky, 0.78), t);
    this.horizon.lerp(overcast(m.horizon, 0.72).lerp(HAZE, heat * 0.4), t);
    this.sun.color.lerp(c.set(m.sun), t);
    this.sun.intensity += (m.sunPower * (1 - grey * 0.78 + heat * 0.14) - this.sun.intensity) * t;
    this.hemi.color.lerp(overcast(m.ambient, 0.95), t);
    this.hemi.groundColor.lerp(overcast(m.ground, 0.95), t);
    this.hemi.intensity += (m.ambientPower * (1 + grey * 0.12) - this.hemi.intensity) * t;
    this.lightFrom.lerp(new THREE.Vector3(...m.from), t);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(this.horizon);
    fog.near = 34 - this.rain.amount * 20;
    fog.far = 88 - this.rain.amount * 34;
    if (t === 1 || this.frames % 20 === 0) {
      const { position, color } = this.dome.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        c.copy(this.horizon).lerp(this.sky, Math.max(0, Math.min(1, position.getY(i) / 70)));
        color.setXYZ(i, c.r, c.g, c.b);
      }
      color.needsUpdate = true;
    }
    const night = NIGHT[this.sim.bridge.timePhase] ?? 0;
    this.night += (night - this.night) * t;
    this.world?.setNight(this.night);
    this.stars.visible = this.night > 0.05;
    this.stars.material.opacity = this.night * 0.9 * (1 - grey);
    this.stars.position.copy(this.camera.position);
    (this.clouds.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = 0.85 - this.night * 0.7;
    (this.clouds.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.color.setScalar(1 - grey * 0.34);
    this.clouds.scale.set(1 + grey * 0.35, 1 - grey * 0.18, 1 + grey * 0.35);
    const inside = this.roomAt(this.look.x, this.look.z);
    this.nearLight.intensity = this.night * (inside ? 26 : 9);
    this.nearLight.position.set(this.look.x, 2.7, this.look.z);
    this.dome.position.copy(this.camera.position);
    this.clouds.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.clouds.rotation.y = this.time * 0.004;
    // Snapped to the shadow map's own grid, or edges crawl as the player walks
    const g = 38 / this.sun.shadow.mapSize.x;
    const x = Math.round(this.look.x / g) * g;
    const z = Math.round(this.look.z / g) * g;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x, 0, z).add(this.lightFrom);
  }

  /** Give up resolution, then shadows, before giving up smoothness. */
  private adapt(raw: number) {
    if (raw > 0.4 || document.hidden) return;
    this.slow.time += raw;
    this.slow.frames++;
    if (this.slow.time < 2.5) return;
    const fps = this.slow.frames / this.slow.time;
    this.slow.time = this.slow.frames = 0;
    if (fps > 34 || this.slow.step >= 4) return;
    this.slow.step++;
    if (this.slow.step === 3) {
      this.sun.castShadow = false;
      return;
    }
    this.pixelRatio = Math.max(0.6, this.pixelRatio * 0.78);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.resize();
  }
}
