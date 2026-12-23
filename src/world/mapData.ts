import { InteractableInfo, InteractableType, MapId } from '../types/game';
import type { StorySign } from '../utils/cerita';
import type { DreamId } from '../utils/impian';
import type { Look, RoamKind } from './crowd';

/**
 * World layout, in tiles. Logic and saves use pixels (tile * TILE_SIZE) and
 * the renderer uses one unit per tile, so both read the same numbers.
 *
 * firestore.rules caps playerX and playerY at 2000, which is 62.5 tiles. The
 * school map is 62 wide for that reason; going wider needs a rules change.
 */
export const TILE_SIZE = 32;

export type Side = 'n' | 's' | 'e' | 'w';

export type GroundKind =
  | 'paving'
  | 'court'
  | 'road'
  | 'soil'
  | 'water'
  | 'sand'
  | 'wood'
  | 'tile'
  | 'terrazzo'
  | 'grass'
  | 'track'
  | 'concrete';

export interface Ground {
  kind: GroundKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Building {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  wallHeight: number;
  wall: number;
  trim: number;
  roof: number;
  floor: GroundKind;
  doors: { side: Side; from: number; to: number }[];
  /** Inner walls as straight segments. */
  partitions?: { x1: number; y1: number; x2: number; y2: number }[];
  /** Kept low where a full wall would hide the player from the camera. */
  partitionHeight?: number;
  dome?: boolean;
  sign: { text: string; bg: string; side: Side };
  /** Scenery houses: solid all the way through, nothing inside. */
  closed?: boolean;
}

export type PropKind =
  | 'counter'
  | 'price_board'
  | 'shelf'
  | 'ledger_desk'
  | 'desk'
  | 'canteen_table'
  | 'food_stall'
  | 'bookshelf'
  | 'reading_table'
  | 'boxes'
  | 'sacks'
  | 'pallet_rack'
  | 'scale'
  | 'market_stall'
  | 'plant_bed'
  | 'bike_rack'
  | 'flagpole'
  | 'hoop'
  | 'bench'
  | 'tree'
  | 'palm'
  | 'bush'
  | 'lamp'
  | 'cart'
  | 'bins'
  | 'bed'
  | 'nightstand'
  | 'dining_table'
  | 'stove'
  | 'sofa'
  | 'rug'
  | 'goal'
  | 'whiteboard'
  | 'bath'
  | 'dispenser'
  | 'portal'
  | 'fridge'
  | 'freezer'
  | 'showcase'
  | 'island'
  | 'wall_shelf'
  | 'planter'
  | 'bunting'
  | 'trophy'
  | 'quiz_board'
  | 'dream_board'
  | 'dream_photo'
  | 'fan'
  | 'sink'
  | 'juice_bar'
  | 'fruit_cart'
  | 'notice'
  | 'bag_rack';

/** What the co-op has bought, the stage it has reached, the shared dreams that came true, and what the neighbours made of the pupil's advice. */
export type Fittings = Record<'rak' | 'kulkas' | 'etalase' | 'gudang' | 'stage' | DreamId | StorySign, number>;
export const NO_FITTINGS: Fittings = {
  rak: 0, kulkas: 0, etalase: 0, gudang: 0, stage: 1, kipas: 0, bacaan: 0, cuci: 0, wisata: 0,
  tini_a: 0, tini_b: 0, jali_a: 0, jali_b: 0, budi_a: 0, budi_b: 0, ijah_a: 0, ijah_b: 0,
};

export interface Prop {
  kind: PropKind;
  x: number;
  y: number;
  /** Quarter turns; 0 faces south. */
  turn?: 0 | 1 | 2 | 3;
  /** Which stock a shelf displays. */
  stockKey?: 'alatTulis' | 'snack' | 'atribut';
  tint?: number;
  /** Only there once the co-op has this much of it. */
  needs?: { key: keyof Fittings; level: number };
}

export const isFitted = (p: Prop, f: Fittings) => !p.needs || f[p.needs.key] >= p.needs.level;

/** Footprint in tiles facing south, and height. No entry: walk straight over. */
export const PROP_SIZE: Partial<
  Record<PropKind, { w: number; d: number; h: number }>
> = {
  counter: { w: 2.3, d: 0.8, h: 1 },
  price_board: { w: 1.9, d: 0.2, h: 2 },
  shelf: { w: 2.6, d: 0.7, h: 1.9 },
  ledger_desk: { w: 1, d: 0.8, h: 0.9 },
  desk: { w: 1.1, d: 0.7, h: 0.8 },
  canteen_table: { w: 1.8, d: 1, h: 0.8 },
  food_stall: { w: 2.6, d: 0.9, h: 1.1 },
  bookshelf: { w: 2.4, d: 0.6, h: 2.1 },
  reading_table: { w: 2.2, d: 1.1, h: 0.8 },
  boxes: { w: 1.3, d: 1.1, h: 1.3 },
  sacks: { w: 1.3, d: 1, h: 0.8 },
  pallet_rack: { w: 3.6, d: 1.1, h: 2.6 },
  scale: { w: 0.9, d: 0.8, h: 1.2 },
  market_stall: { w: 2.6, d: 1.2, h: 1 },
  plant_bed: { w: 3.4, d: 1.1, h: 0.4 },
  bike_rack: { w: 3, d: 1.5, h: 1 },
  flagpole: { w: 0.6, d: 0.6, h: 5 },
  hoop: { w: 0.5, d: 0.5, h: 3 },
  bench: { w: 1.6, d: 0.6, h: 0.8 },
  tree: { w: 0.7, d: 0.7, h: 3 },
  palm: { w: 0.5, d: 0.5, h: 4 },
  bush: { w: 0.8, d: 0.7, h: 0.6 },
  lamp: { w: 0.3, d: 0.3, h: 3 },
  cart: { w: 1.7, d: 0.9, h: 1.6 },
  bins: { w: 1.3, d: 0.5, h: 0.8 },
  bed: { w: 1.4, d: 2.2, h: 0.7 },
  nightstand: { w: 0.6, d: 0.5, h: 0.7 },
  dining_table: { w: 1.7, d: 1, h: 0.8 },
  stove: { w: 2.8, d: 0.7, h: 1 },
  sofa: { w: 2.2, d: 0.8, h: 0.9 },
  goal: { w: 0.7, d: 2.6, h: 1.6 },
  whiteboard: { w: 2.6, d: 0.15, h: 2 },
  bath: { w: 1.8, d: 1, h: 0.9 },
  dispenser: { w: 0.5, d: 0.5, h: 1.4 },
  fridge: { w: 0.9, d: 0.7, h: 1.9 },
  freezer: { w: 1.2, d: 0.7, h: 0.9 },
  showcase: { w: 0.9, d: 0.6, h: 1 },
  island: { w: 1.6, d: 0.8, h: 1 },
  planter: { w: 0.6, d: 0.6, h: 0.9 },
  trophy: { w: 0.6, d: 0.6, h: 1.4 },
  quiz_board: { w: 1.9, d: 0.2, h: 2.1 },
  dream_board: { w: 1.7, d: 0.2, h: 2.1 },
  fan: { w: 0.5, d: 0.5, h: 1.6 },
  sink: { w: 1.5, d: 0.5, h: 1.3 },
  juice_bar: { w: 1.3, d: 0.6, h: 1.3 },
  fruit_cart: { w: 1.7, d: 0.9, h: 1.9 },
  notice: { w: 1, d: 0.3, h: 1.4 },
  bag_rack: { w: 1.2, d: 0.4, h: 1.5 },
};

export interface NpcSpawn {
  id: string;
  name: string;
  x: number;
  y: number;
  facing?: Side;
  interactId?: InteractableType;
  patrol?: { x: number; y: number }[];
  joinsBreakQueue?: boolean;
  /** Home before dark: not out at dawn or at night. */
  daytimeOnly?: boolean;
  /** Wanders between places that suit the hour. See crowd.ts. */
  roams?: RoamKind;
  look?: Look;
}

export interface Fence {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  height: number;
  style: 'wall' | 'picket';
}

export interface WorldMap {
  id: MapId;
  title: string;
  cols: number;
  rows: number;
  grounds: Ground[];
  buildings: Building[];
  fences: Fence[];
  props: Prop[];
  signs: { text: string; x: number; y: number; bg: string }[];
  npcs: NpcSpawn[];
  /** Tiles; `pointAt` in the simulation turns these into pixels. */
  stations: { id: InteractableType; label: string; action: string; x: number; y: number }[];
  queueSlots: { x: number; y: number }[];
  spawn: { x: number; y: number };
}

const CREAM = 0xf6ead2;
const TERRACOTTA = 0xb9502f;
const TEAL = 0x12807a;

export const SCHOOL_MAP: WorldMap = {
  id: 'school',
  title: 'SMPN 3 Besuki',
  cols: 62,
  rows: 62,
  spawn: { x: 17.5, y: 21 },
  grounds: [
    // Halaman utama
    { kind: 'paving', x: 11, y: 10, w: 14, h: 12 },
    { kind: 'paving', x: 16, y: 21, w: 4, h: 4 },
    { kind: 'court', x: 13, y: 12, w: 10, h: 8 },
    { kind: 'paving', x: 24, y: 9.6, w: 12, h: 2.4 },
    // Jalan sekolah ke timur, dan cabangnya
    { kind: 'road', x: 25, y: 14, w: 37, h: 3 },
    { kind: 'paving', x: 40, y: 9, w: 2, h: 5 },
    { kind: 'paving', x: 53, y: 11, w: 2, h: 3 },
    { kind: 'paving', x: 42, y: 17, w: 2, h: 1.6 },
    { kind: 'concrete', x: 49.5, y: 17.6, w: 11, h: 5 },
    // Jalan kampung di luar gerbang
    { kind: 'road', x: 0, y: 25, w: 62, h: 3.4 },
    { kind: 'paving', x: 8, y: 28.4, w: 3, h: 1.8 },
    { kind: 'sand', x: 41, y: 29.4, w: 20, h: 13 },
    // Sawah di ujung selatan
    { kind: 'water', x: 1, y: 40, w: 11.4, h: 5 },
    { kind: 'water', x: 14.6, y: 40, w: 11.2, h: 5 },
    { kind: 'water', x: 27, y: 40, w: 9.4, h: 5 },
    // Jalan setapak lewat pematang: jalan pintas dari rumah ke sekolah
    { kind: 'soil', x: 14.4, y: 28.4, w: 1.6, h: 9.6 },
    { kind: 'soil', x: 12.6, y: 37, w: 3.4, h: 1.6 },
    { kind: 'soil', x: 12.6, y: 38.6, w: 1.6, h: 7.6 },
    // Kampung selatan
    { kind: 'road', x: 37.2, y: 28.4, w: 3.2, h: 17.8 },
    { kind: 'road', x: 0, y: 46.2, w: 62, h: 3.2 },
    { kind: 'paving', x: 8, y: 49.4, w: 2, h: 1.6 },
    { kind: 'paving', x: 22, y: 49.4, w: 2, h: 1.6 },
    { kind: 'paving', x: 52, y: 49.4, w: 3, h: 1.6 },
    { kind: 'track', x: 30, y: 50.6, w: 14, h: 10.4 },
    { kind: 'grass', x: 31.6, y: 52.4, w: 10.8, h: 6.8 },
  ],
  buildings: [
    {
      id: 'ruang_guru', x: 2, y: 2, w: 8, h: 6, wallHeight: 3,
      wall: CREAM, trim: 0x8a5a3b, roof: TERRACOTTA, floor: 'wood',
      doors: [{ side: 's', from: 5, to: 7 }],
      sign: { text: 'RUANG GURU', bg: '#78350F', side: 's' },
    },
    {
      id: 'kelas', x: 2, y: 9, w: 8, h: 11, wallHeight: 3,
      wall: CREAM, trim: 0x8a5a3b, roof: TERRACOTTA, floor: 'wood',
      doors: [
        { side: 'e', from: 11, to: 13 },
        { side: 'e', from: 16, to: 18 },
      ],
      partitions: [{ x1: 2, y1: 14.5, x2: 10, y2: 14.5 }], partitionHeight: 1.2,
      sign: { text: 'KELAS 7A · 7B', bg: '#78350F', side: 'e' },
    },
    {
      id: 'koperasi', x: 13, y: 2, w: 11, h: 8, wallHeight: 3.2,
      wall: 0xfff3dc, trim: TEAL, roof: TEAL, floor: 'tile',
      doors: [{ side: 's', from: 17, to: 21 }],
      sign: { text: 'KOPERASI SEKOLAH', bg: '#0F766E', side: 's' },
    },
    {
      id: 'kantin', x: 26, y: 2, w: 9, h: 7, wallHeight: 3,
      wall: 0xffe9c7, trim: 0xb45309, roof: 0xc96a2b, floor: 'terrazzo',
      doors: [{ side: 's', from: 28, to: 33 }],
      sign: { text: 'KANTIN BU TINI', bg: '#B45309', side: 's' },
    },
    {
      id: 'gudang', x: 37, y: 2, w: 8, h: 7, wallHeight: 3.2,
      wall: 0xe3e0d6, trim: 0x57606a, roof: 0x5b6b7a, floor: 'concrete',
      doors: [{ side: 's', from: 40, to: 42 }],
      sign: { text: 'GUDANG KOPERASI', bg: '#334155', side: 's' },
    },
    {
      id: 'perpustakaan', x: 48, y: 2, w: 12, h: 9, wallHeight: 3.4,
      wall: 0xf3ead9, trim: 0x1e40af, roof: 0x3b5b92, floor: 'wood',
      doors: [{ side: 's', from: 53, to: 55 }],
      sign: { text: 'PERPUSTAKAAN', bg: '#1E3A8A', side: 's' },
    },
    {
      id: 'warung_ijah', x: 6, y: 30, w: 8, h: 6, wallHeight: 2.8,
      wall: 0xcfe8d8, trim: 0x166534, roof: 0x9c4a2a, floor: 'concrete',
      doors: [{ side: 'n', from: 8, to: 11 }],
      sign: { text: 'WARUNG BU IJAH', bg: '#166534', side: 'n' },
    },
    {
      id: 'rumah_1', x: 20, y: 31, w: 7, h: 6, wallHeight: 2.8,
      wall: 0xf4d9c6, trim: 0x7c2d12, roof: 0xa8452c, floor: 'concrete',
      doors: [], closed: true,
      sign: { text: 'RUMAH PAK RT', bg: '#7C2D12', side: 'n' },
    },
    {
      id: 'rumah_2', x: 30, y: 31, w: 7, h: 6, wallHeight: 2.8,
      wall: 0xd8e4f5, trim: 0x1e3a8a, roof: 0x8a3f27, floor: 'concrete',
      doors: [], closed: true,
      sign: { text: 'KOS PUTRA', bg: '#1E3A8A', side: 'n' },
    },
    {
      id: 'rumahku', x: 3, y: 51, w: 15, h: 9, wallHeight: 2.8,
      wall: 0xfdeccb, trim: 0x0f766e, roof: 0xb9502f, floor: 'terrazzo',
      doors: [{ side: 'n', from: 8, to: 10 }],
      partitions: [
        { x1: 3, y1: 55.6, x2: 6.4, y2: 55.6 },
        { x1: 8, y1: 55.6, x2: 10.2, y2: 55.6 },
        { x1: 12, y1: 55.6, x2: 18, y2: 55.6 },
        { x1: 15, y1: 57.7, x2: 15, y2: 60 },
        { x1: 9.2, y1: 55.6, x2: 9.2, y2: 60 },
      ],
      partitionHeight: 1.2,
      sign: { text: 'RUMAHKU', bg: '#0F766E', side: 'n' },
    },
    {
      id: 'musala', x: 19, y: 51, w: 8, h: 7, wallHeight: 3,
      wall: 0xf4f7ee, trim: 0x15803d, roof: 0x2f7d5b, floor: 'tile', dome: true,
      doors: [{ side: 'n', from: 22, to: 24 }],
      sign: { text: 'MUSALA AL-IKHLAS', bg: '#166534', side: 'n' },
    },
    {
      id: 'balai_warga', x: 47, y: 51, w: 12, h: 8, wallHeight: 3.2,
      wall: 0xfbe9d0, trim: 0xb91c1c, roof: 0x9c4a2a, floor: 'tile',
      doors: [{ side: 'n', from: 52, to: 55 }],
      sign: { text: 'BALAI WARGA & BANK SAMPAH', bg: '#B91C1C', side: 'n' },
    },
    {
      id: 'pos_ronda', x: 43, y: 43, w: 3.4, h: 2.6, wallHeight: 2.3,
      wall: 0xe8d3a8, trim: 0x7a4a26, roof: 0x8a5530, floor: 'wood',
      doors: [], closed: true,
      sign: { text: 'POS RONDA', bg: '#7A4A26', side: 's' },
    },
  ],
  fences: [
    { x1: 0, y1: 23.3, x2: 16, y2: 23.3, height: 1.4, style: 'wall' },
    { x1: 20, y1: 23.3, x2: 62, y2: 23.3, height: 1.4, style: 'wall' },
    // Pagar kebun, terbuka di sisi utara
    { x1: 38, y1: 18.6, x2: 42, y2: 18.6, height: 0.7, style: 'picket' },
    { x1: 44, y1: 18.6, x2: 48, y2: 18.6, height: 0.7, style: 'picket' },
    { x1: 38, y1: 18.6, x2: 38, y2: 22.8, height: 0.7, style: 'picket' },
    { x1: 48, y1: 18.6, x2: 48, y2: 22.8, height: 0.7, style: 'picket' },
  ],
  props: [
    // Koperasi
    { kind: 'counter', x: 15.5, y: 5.2 },
    { kind: 'price_board', x: 18, y: 2.5 },
    { kind: 'shelf', x: 21.4, y: 2.75, stockKey: 'alatTulis' },
    { kind: 'shelf', x: 23.2, y: 6, turn: 1, stockKey: 'snack' },
    { kind: 'shelf', x: 22.4, y: 9.25, turn: 2, stockKey: 'atribut' },
    { kind: 'ledger_desk', x: 13.95, y: 8.2, turn: 3 },
    // Perabot yang dibeli lewat Kembangkan
    { kind: 'wall_shelf', x: 21.4, y: 2.46, needs: { key: 'rak', level: 1 } },
    { kind: 'wall_shelf', x: 23.54, y: 6, turn: 1, needs: { key: 'rak', level: 2 } },
    { kind: 'wall_shelf', x: 18, y: 2.46, needs: { key: 'rak', level: 3 } },
    { kind: 'fridge', x: 13.8, y: 2.7, needs: { key: 'kulkas', level: 1 } },
    { kind: 'fridge', x: 14.75, y: 2.7, needs: { key: 'kulkas', level: 2 } },
    { kind: 'freezer', x: 16.2, y: 2.7, needs: { key: 'kulkas', level: 3 } },
    { kind: 'showcase', x: 13.8, y: 5.2, needs: { key: 'etalase', level: 1 } },
    { kind: 'island', x: 19.5, y: 5.4, needs: { key: 'etalase', level: 2 } },
    { kind: 'island', x: 19.5, y: 7.2, needs: { key: 'etalase', level: 3 } },
    { kind: 'boxes', x: 39.4, y: 5.2, needs: { key: 'gudang', level: 1 } },
    { kind: 'boxes', x: 40.9, y: 5.2, turn: 2, needs: { key: 'gudang', level: 2 } },
    { kind: 'boxes', x: 42.4, y: 5.2, needs: { key: 'gudang', level: 3 } },
    // Tanda koperasi naik tahap
    { kind: 'bunting', x: 18.5, y: 10.75, needs: { key: 'stage', level: 2 } },
    { kind: 'planter', x: 16.4, y: 10.5, needs: { key: 'stage', level: 3 } },
    { kind: 'planter', x: 21.6, y: 10.5, needs: { key: 'stage', level: 3 } },
    { kind: 'trophy', x: 13.8, y: 6.6, needs: { key: 'stage', level: 4 } },
    // Impian bersama yang sudah terwujud
    { kind: 'dream_photo', x: 13.6, y: 10.4, needs: { key: 'wisata', level: 1 } },
    { kind: 'fan', x: 2.8, y: 9.9, needs: { key: 'kipas', level: 1 } },
    { kind: 'fan', x: 2.8, y: 15.2, needs: { key: 'kipas', level: 1 } },
    { kind: 'bookshelf', x: 59.4, y: 8.6, turn: 1, needs: { key: 'bacaan', level: 1 } },
    { kind: 'sink', x: 27, y: 9.45, needs: { key: 'cuci', level: 1 } },
    // Hasil cerita warga, sesuai saran yang dipilih siswa
    { kind: 'juice_bar', x: 28, y: 3.4, needs: { key: 'tini_a', level: 1 } },
    { kind: 'canteen_table', x: 33, y: 10.8, needs: { key: 'tini_b', level: 1 } },
    { kind: 'fruit_cart', x: 47.2, y: 31, needs: { key: 'jali_a', level: 1 } },
    { kind: 'fruit_cart', x: 47.2, y: 31, needs: { key: 'jali_b', level: 1 } },
    { kind: 'reading_table', x: 45, y: 11.9, needs: { key: 'budi_a', level: 1 } },
    { kind: 'trophy', x: 59.2, y: 4.6, needs: { key: 'budi_b', level: 1 } },
    { kind: 'notice', x: 12.4, y: 29.4, turn: 2, needs: { key: 'ijah_a', level: 1 } },
    { kind: 'bag_rack', x: 12.4, y: 29.4, turn: 2, needs: { key: 'ijah_b', level: 1 } },
    // Ruang guru dan kelas
    { kind: 'desk', x: 4, y: 4.2 },
    { kind: 'desk', x: 8, y: 4.2 },
    { kind: 'bookshelf', x: 6, y: 2.7 },
    { kind: 'desk', x: 4, y: 11 }, { kind: 'desk', x: 6, y: 11 },
    { kind: 'desk', x: 4, y: 13 }, { kind: 'desk', x: 6, y: 13 },
    { kind: 'desk', x: 4, y: 16.4 }, { kind: 'desk', x: 6, y: 16.4 },
    { kind: 'desk', x: 4, y: 18.4 }, { kind: 'desk', x: 6, y: 18.4 },
    // Kantin
    { kind: 'food_stall', x: 30.5, y: 3.6 },
    { kind: 'canteen_table', x: 27.8, y: 6.2 },
    { kind: 'canteen_table', x: 33.2, y: 6.2 },
    { kind: 'dispenser', x: 34.3, y: 2.7 },
    // Gudang
    { kind: 'pallet_rack', x: 39.2, y: 2.95 },
    { kind: 'pallet_rack', x: 42.9, y: 2.95 },
    { kind: 'boxes', x: 38, y: 7.9 },
    { kind: 'sacks', x: 43.9, y: 7.9 },
    { kind: 'ledger_desk', x: 44.2, y: 5.4, turn: 1 },
    // Perpustakaan
    { kind: 'bookshelf', x: 50, y: 2.7 }, { kind: 'bookshelf', x: 52.8, y: 2.7 },
    { kind: 'bookshelf', x: 55.6, y: 2.7 }, { kind: 'bookshelf', x: 58.3, y: 2.7 },
    { kind: 'bookshelf', x: 48.7, y: 6, turn: 3 },
    { kind: 'reading_table', x: 51.5, y: 8 }, { kind: 'reading_table', x: 57, y: 8 },
    { kind: 'ledger_desk', x: 57.6, y: 5.2 },
    // Halaman
    { kind: 'flagpole', x: 18, y: 11.2 },
    { kind: 'quiz_board', x: 23.2, y: 10.4 },
    { kind: 'dream_board', x: 13.6, y: 10.4 },
    { kind: 'hoop', x: 12.6, y: 16 }, { kind: 'hoop', x: 23.4, y: 16, turn: 2 },
    { kind: 'bench', x: 11.5, y: 13.5, turn: 3 }, { kind: 'bench', x: 11.5, y: 18.2, turn: 3 },
    { kind: 'bench', x: 24.4, y: 12.8, turn: 1 }, { kind: 'bench', x: 24.4, y: 19, turn: 1 },
    { kind: 'bins', x: 25, y: 9.2 },
    { kind: 'lamp', x: 11.2, y: 10.4 }, { kind: 'lamp', x: 24.8, y: 21.6 },
    { kind: 'lamp', x: 36.4, y: 13.6 }, { kind: 'lamp', x: 47, y: 13.6 }, { kind: 'lamp', x: 58, y: 13.6 },
    { kind: 'tree', x: 1.2, y: 1.2 }, { kind: 'tree', x: 11.5, y: 3.5 }, { kind: 'tree', x: 11.5, y: 7 },
    { kind: 'tree', x: 25, y: 3.5 }, { kind: 'tree', x: 35.9, y: 5 }, { kind: 'tree', x: 34.5, y: 12.6 },
    { kind: 'tree', x: 4, y: 21.7 }, { kind: 'tree', x: 9, y: 21.6 }, { kind: 'tree', x: 13.4, y: 21.7 },
    { kind: 'tree', x: 23, y: 21.7 }, { kind: 'tree', x: 28, y: 19 }, { kind: 'tree', x: 32, y: 21.5 },
    { kind: 'tree', x: 36, y: 19.5 }, { kind: 'tree', x: 46.5, y: 4 }, { kind: 'tree', x: 46.5, y: 10.5 },
    { kind: 'tree', x: 61, y: 6 }, { kind: 'tree', x: 61, y: 12 },
    { kind: 'bush', x: 15, y: 22.4 }, { kind: 'bush', x: 21, y: 22.4 },
    { kind: 'bush', x: 38.6, y: 10 }, { kind: 'bush', x: 43.4, y: 10 },
    { kind: 'bush', x: 51.8, y: 11.8 }, { kind: 'bush', x: 56.2, y: 11.8 },
    // Kebun sekolah
    { kind: 'plant_bed', x: 40.2, y: 20, tint: 0x3f9142 }, { kind: 'plant_bed', x: 45.8, y: 20, tint: 0xd9483b },
    { kind: 'plant_bed', x: 40.2, y: 22, tint: 0x7bb342 }, { kind: 'plant_bed', x: 45.8, y: 22, tint: 0x5b8c2a },
    // Parkiran
    { kind: 'bike_rack', x: 52, y: 19 }, { kind: 'bike_rack', x: 56, y: 19 },
    // Kampung
    { kind: 'counter', x: 9.6, y: 33.4, turn: 2 },
    { kind: 'shelf', x: 7.6, y: 35.25, turn: 2, stockKey: 'snack' },
    { kind: 'shelf', x: 11.6, y: 35.25, turn: 2, stockKey: 'snack' },
    { kind: 'cart', x: 17, y: 30.4 }, { kind: 'bench', x: 4.6, y: 30.4, turn: 2 },
    { kind: 'palm', x: 2.5, y: 32 }, { kind: 'palm', x: 18.4, y: 35 }, { kind: 'palm', x: 28.5, y: 38 },
    { kind: 'palm', x: 41.6, y: 44.6 }, { kind: 'palm', x: 60.8, y: 43.6 },
    { kind: 'tree', x: 3, y: 37.5 }, { kind: 'tree', x: 18.5, y: 38.4 },
    { kind: 'lamp', x: 14.6, y: 29 }, { kind: 'lamp', x: 28.5, y: 29 }, { kind: 'lamp', x: 40.9, y: 29 },
    // Pasar pagi
    { kind: 'market_stall', x: 44.5, y: 32.5, tint: 0xdc2626 }, { kind: 'market_stall', x: 50, y: 32.5, tint: 0x16a34a },
    { kind: 'market_stall', x: 55.5, y: 32.5, tint: 0xf59e0b }, { kind: 'market_stall', x: 44.5, y: 38.5, tint: 0x2563eb, turn: 2 },
    { kind: 'market_stall', x: 50, y: 38.5, tint: 0x7c3aed, turn: 2 }, { kind: 'market_stall', x: 55.5, y: 38.5, tint: 0xdb2777, turn: 2 },
    { kind: 'sacks', x: 59, y: 35 }, { kind: 'boxes', x: 42, y: 35.5 },
    // Kelas 7A: papan tulis di depan
    { kind: 'whiteboard', x: 6, y: 9.4 },
    // Rumah: ruang depan, kamar, dapur
    { kind: 'sofa', x: 5.2, y: 51.85 }, { kind: 'bookshelf', x: 3.6, y: 53.9, turn: 3 },
    { kind: 'rug', x: 13.2, y: 53.2, turn: 1, tint: 0x0f766e },
    { kind: 'bed', x: 4.1, y: 58.55 }, { kind: 'nightstand', x: 5.3, y: 59.5 },
    { kind: 'desk', x: 7.8, y: 59.3, turn: 2 },
    { kind: 'dining_table', x: 11.4, y: 57.7 }, { kind: 'stove', x: 13, y: 59.45, turn: 2 },
    { kind: 'bush', x: 6.6, y: 50.4 }, { kind: 'bush', x: 11.4, y: 50.4 }, { kind: 'cart', x: 14.6, y: 50.2 },
    { kind: 'bath', x: 16.8, y: 59.3, turn: 2 }, { kind: 'boxes', x: 17, y: 51.9 },
    // Musala
    // Saf menghadap ke barat, seperti kiblat dari Besuki
    { kind: 'rug', x: 22.6, y: 53.6, turn: 1, tint: 0x166534 }, { kind: 'rug', x: 22.6, y: 54.7, turn: 1, tint: 0x166534 },
    { kind: 'rug', x: 22.6, y: 55.8, turn: 1, tint: 0x166534 }, { kind: 'bookshelf', x: 20.5, y: 57.4, turn: 2 },
    // Lapangan
    { kind: 'goal', x: 32, y: 55.8 }, { kind: 'goal', x: 42, y: 55.8, turn: 2 },
    { kind: 'bench', x: 45.4, y: 53.4, turn: 1 }, { kind: 'bench', x: 45.4, y: 57, turn: 1 },
    { kind: 'bins', x: 28.9, y: 52 },
    // Balai warga
    { kind: 'reading_table', x: 50, y: 55 }, { kind: 'reading_table', x: 50, y: 57.4 },
    { kind: 'scale', x: 57, y: 54 }, { kind: 'bins', x: 57, y: 52 }, { kind: 'boxes', x: 58, y: 57.6 }, { kind: 'sacks', x: 56, y: 58 },
    // Tepi jalan kampung selatan
    { kind: 'lamp', x: 6, y: 45.7 }, { kind: 'lamp', x: 20, y: 45.7 }, { kind: 'lamp', x: 34, y: 45.7 },
    { kind: 'lamp', x: 48, y: 45.7 }, { kind: 'lamp', x: 60, y: 45.7 }, { kind: 'lamp', x: 16.6, y: 37.6 },
    { kind: 'bench', x: 50, y: 44.4 }, { kind: 'bench', x: 54, y: 44.4 },
    { kind: 'tree', x: 52, y: 44 }, { kind: 'tree', x: 57.4, y: 44.2 }, { kind: 'tree', x: 18.5, y: 60.7 },
    { kind: 'tree', x: 28.6, y: 57 }, { kind: 'tree', x: 45.6, y: 60.6 }, { kind: 'tree', x: 60.6, y: 52 },
    { kind: 'palm', x: 1.4, y: 53 }, { kind: 'palm', x: 1.6, y: 59 }, { kind: 'palm', x: 60.8, y: 59.4 }, { kind: 'palm', x: 22, y: 60.4 },
    { kind: 'portal', x: 60.4, y: 15.5 },
  ],
  signs: [
    { text: 'SMPN 3 BESUKI', x: 18, y: 23.3, bg: '#1E3A8A' },
    { text: 'KE GROSIR PAK DARTO →', x: 58.6, y: 13.3, bg: '#D97706' },
    { text: 'KEBUN SEKOLAH', x: 43, y: 18.5, bg: '#3F6212' },
    { text: 'PARKIR SEPEDA', x: 54, y: 17.7, bg: '#475569' },
    { text: 'PASAR PAGI', x: 50, y: 29.6, bg: '#B91C1C' },
    { text: 'LAPANGAN WARGA', x: 37, y: 50.4, bg: '#3F6212' },
    { text: '↑ SEKOLAH', x: 13.4, y: 45.9, bg: '#1E3A8A' },
  ],
  npcs: [
    { id: 'bu_rahma', name: 'Bu Rahma', x: 15.4, y: 11, facing: 's', interactId: 'npc_bu_rahma' },
    {
      id: 'sari', name: 'Sari', x: 16.4, y: 4, facing: 's', interactId: 'npc_sari',
      patrol: [{ x: 16.4, y: 4 }, { x: 14.8, y: 4 }],
    },
    {
      id: 'dimas', name: 'Dimas (OSIS)', x: 13.5, y: 15.5, interactId: 'npc_dimas',
      patrol: [{ x: 13.8, y: 15.5 }, { x: 13.8, y: 18.6 }, { x: 16.4, y: 18.6 }],
    },
    { id: 'bu_tini', name: 'Bu Tini', x: 30.5, y: 2.8, facing: 's', interactId: 'npc_bu_tini' },
    { id: 'pak_budi', name: 'Pak Budi', x: 57.6, y: 4.3, facing: 's', interactId: 'npc_pak_budi' },
    { id: 'bu_ijah', name: 'Bu Ijah', x: 9.6, y: 34.3, facing: 'n', interactId: 'npc_bu_ijah' },
    { id: 'bang_jali', name: 'Bang Jali', x: 50, y: 31.3, facing: 's', interactId: 'npc_bang_jali' },
    {
      id: 'siswa_1', name: 'Riko', x: 16, y: 14, daytimeOnly: true, joinsBreakQueue: true,
      patrol: [{ x: 16, y: 14 }, { x: 21, y: 14 }, { x: 21, y: 18 }, { x: 16, y: 18 }],
    },
    {
      id: 'siswa_2', name: 'Nabila', x: 10.7, y: 12, daytimeOnly: true, joinsBreakQueue: true,
      patrol: [{ x: 10.7, y: 12 }, { x: 12.4, y: 20.8 }, { x: 19, y: 20.8 }],
    },
    {
      id: 'siswa_3', name: 'Bagus', x: 28, y: 10.6, daytimeOnly: true, joinsBreakQueue: true,
      patrol: [{ x: 28, y: 10.6 }, { x: 34, y: 10.6 }, { x: 25, y: 11 }],
    },
    {
      id: 'siswa_4', name: 'Maya', x: 20, y: 16, daytimeOnly: true, joinsBreakQueue: true,
      patrol: [{ x: 20, y: 16 }, { x: 15, y: 16 }, { x: 15, y: 12.6 }],
    },
    {
      id: 'siswa_5', name: 'Tono', x: 32, y: 15.5, daytimeOnly: true,
      patrol: [{ x: 29, y: 15.6 }, { x: 45, y: 15.6 }, { x: 43, y: 21 }],
    },
    {
      id: 'siswa_6', name: 'Ayu', x: 54, y: 9.6, daytimeOnly: true,
      patrol: [{ x: 54, y: 9.6 }, { x: 54, y: 5 }, { x: 50.4, y: 5 }],
    },
    {
      id: 'warga_1', name: 'Pak Slamet', x: 22, y: 26.6,
      patrol: [{ x: 5, y: 26.6 }, { x: 38, y: 26.6 }],
    },
    {
      id: 'warga_2', name: 'Bu Wati', x: 47, y: 35.5,
      patrol: [{ x: 44.5, y: 35.4 }, { x: 55.5, y: 35.4 }, { x: 50, y: 30.4 }],
    },
    { id: 'bu_nila', name: 'Bu Nila', x: 8.4, y: 10.4, facing: 's', interactId: 'npc_bu_nila' },
    { id: 'ibu', name: 'Ibu', x: 13.6, y: 57.4, facing: 'w', interactId: 'npc_ibu' },
    { id: 'pak_joko', name: 'Pak Joko (PJOK)', x: 36, y: 51.5, facing: 's', interactId: 'npc_pak_joko' },
    { id: 'pak_rt', name: 'Pak RT', x: 53.5, y: 55, facing: 'n', interactId: 'npc_pak_rt' },
    {
      id: 'siswa_7', name: 'Rafi', x: 31, y: 51.6, daytimeOnly: true,
      patrol: [{ x: 30.8, y: 51.5 }, { x: 43.2, y: 51.5 }, { x: 43.2, y: 60.2 }, { x: 30.8, y: 60.2 }],
    },
    {
      id: 'siswa_8', name: 'Intan', x: 43, y: 60, daytimeOnly: true,
      patrol: [{ x: 43.2, y: 60.2 }, { x: 30.8, y: 60.2 }, { x: 30.8, y: 51.5 }, { x: 43.2, y: 51.5 }],
    },
    {
      id: 'warga_4', name: 'Mbak Lastri', x: 30, y: 47.8,
      patrol: [{ x: 18, y: 47.8 }, { x: 46, y: 47.8 }, { x: 38.8, y: 40 }],
    },
  ],
  stations: [
    { id: 'npc_bu_rahma', label: 'Bu Rahma', action: 'Bicara dengan Bu Rahma', x: 15.4, y: 11 },
    { id: 'npc_sari', label: 'Sari', action: 'Bicara dengan Sari', x: 16.4, y: 4 },
    { id: 'npc_dimas', label: 'Dimas (Ketua OSIS)', action: 'Bicara dengan Dimas', x: 13.5, y: 15.5 },
    { id: 'npc_bu_tini', label: 'Bu Tini (Kantin)', action: 'Makan atau Bantu Bu Tini', x: 30.5, y: 4.3 },
    { id: 'npc_pak_budi', label: 'Pak Budi (Perpustakaan)', action: 'Baca Data dengan Pak Budi', x: 57.6, y: 5.4 },
    { id: 'npc_bu_ijah', label: 'Bu Ijah (Warung)', action: 'Belanja atau Bantu Bu Ijah', x: 9.6, y: 33.2 },
    { id: 'npc_bang_jali', label: 'Bang Jali (Pasar)', action: 'Jajan atau Bantu Bang Jali', x: 50, y: 32.7 },
    { id: 'obj_kasir', label: 'Meja Kasir Koperasi', action: 'Buka Meja Kasir', x: 15.5, y: 5.6 },
    { id: 'obj_papan_harga', label: 'Papan Harga', action: 'Periksa Papan Harga', x: 18, y: 3 },
    { id: 'obj_rak_tulis', label: 'Rak Alat Tulis', action: 'Periksa Rak Alat Tulis', x: 21.4, y: 3.3 },
    { id: 'obj_rak_snack', label: 'Rak Camilan', action: 'Periksa Rak Camilan', x: 22.7, y: 6 },
    { id: 'obj_rak_atribut', label: 'Rak Atribut', action: 'Periksa Rak Atribut', x: 22.4, y: 8.7 },
    { id: 'obj_buku_utang', label: 'Buku Utang', action: 'Buka Buku Utang', x: 14.5, y: 8.2 },
    { id: 'obj_gudang', label: 'HP Pesanan Stok', action: 'Pesan Stok lewat HP', x: 43.6, y: 5.4 },
    { id: 'obj_kebun', label: 'Kebun Sekolah', action: 'Hitung Panen Kebun', x: 43, y: 20.4 },
    { id: 'npc_bu_nila', label: 'Bu Nila (Bahasa Indonesia)', action: 'Ikut Kelas Bu Nila', x: 8.4, y: 11.2 },
    { id: 'obj_pojok_baca', label: 'Pojok Baca', action: 'Baca di Pojok Baca', x: 51.5, y: 7 },
    { id: 'obj_alarm', label: 'Jam Weker', action: 'Susun Jadwal Pagi', x: 5.5, y: 58.9 },
    { id: 'obj_kasur', label: 'Tempat Tidur', action: 'Tidur', x: 5.1, y: 57.4 },
    { id: 'obj_meja_belajar', label: 'Meja Belajar', action: 'Tutup Buku Kas Harian', x: 7.8, y: 58.4 },
    { id: 'obj_meja_makan', label: 'Meja Makan', action: 'Makan dan Minum', x: 11.4, y: 56.8 },
    { id: 'npc_ibu', label: 'Ibu', action: 'Bicara dengan Ibu', x: 13.6, y: 57.4 },
    { id: 'obj_ibadah', label: 'Sudut Doa', action: 'Beribadah', x: 13.2, y: 53.2 },
    { id: 'obj_musala', label: 'Musala', action: 'Beribadah', x: 23, y: 54.6 },
    { id: 'npc_pak_joko', label: 'Pak Joko (PJOK)', action: 'Olahraga Bersama Pak Joko', x: 36, y: 52.2 },
    { id: 'npc_pak_rt', label: 'Pak RT', action: 'Ikut Kegiatan Warga', x: 53.5, y: 54.2 },
    { id: 'obj_bank_sampah', label: 'Bank Sampah', action: 'Timbang di Bank Sampah', x: 57, y: 55 },
    { id: 'obj_sofa', label: 'Sofa', action: 'Istirahat di Sofa', x: 5.2, y: 52.7 },
    { id: 'obj_kamar_mandi', label: 'Kamar Mandi', action: 'Mandi', x: 16.6, y: 58.1 },
    { id: 'obj_dispenser', label: 'Dispenser Air', action: 'Isi Air Minum', x: 34.2, y: 3.5 },
    { id: 'obj_papan_impian', label: 'Papan Impian', action: 'Lihat Papan Impian', x: 13.4, y: 11.1 },
    { id: 'obj_papan_hitung', label: 'Papan Hitung Cepat', action: 'Main Hitung Cepat', x: 23, y: 11.1 },
    { id: 'obj_bangku_sekolah', label: 'Bangku Halaman', action: 'Duduk Istirahat', x: 23.7, y: 12.8 },
    { id: 'obj_bangku_lapangan', label: 'Bangku Lapangan', action: 'Duduk Istirahat', x: 44.7, y: 57 },
    { id: 'portal_to_wholesale', label: 'Jalan ke Toko Grosir Pak Darto', action: 'Ke Toko Pak Darto', x: 60.4, y: 15.5 },
  ],
  queueSlots: [
    { x: 15.5, y: 6.6 }, { x: 15.5, y: 7.5 }, { x: 15.7, y: 8.4 }, { x: 16.6, y: 8.9 },
  ],
};

export const WHOLESALE_MAP: WorldMap = {
  id: 'wholesale',
  title: 'Toko Grosir Pak Darto',
  cols: 34,
  rows: 24,
  spawn: { x: 3.4, y: 10.5 },
  grounds: [
    { kind: 'road', x: 0, y: 9, w: 7, h: 3 },
    { kind: 'concrete', x: 4, y: 3, w: 3, h: 15 },
  ],
  buildings: [
    {
      id: 'grosir', x: 7, y: 2, w: 24, h: 18, wallHeight: 4,
      wall: 0xf1e3c4, trim: 0xb45309, roof: 0x9c4a2a, floor: 'concrete',
      doors: [{ side: 'w', from: 8.6, to: 12.4 }],
      sign: { text: 'TOKO GROSIR PAK DARTO', bg: '#B45309', side: 'w' },
    },
  ],
  fences: [
    { x1: 0, y1: 1, x2: 34, y2: 1, height: 1.4, style: 'wall' },
    { x1: 0, y1: 22.6, x2: 34, y2: 22.6, height: 1.4, style: 'wall' },
  ],
  props: [
    { kind: 'counter', x: 13, y: 8 },
    { kind: 'pallet_rack', x: 11, y: 2.95 }, { kind: 'pallet_rack', x: 15.4, y: 2.95 },
    { kind: 'pallet_rack', x: 19.8, y: 2.95 }, { kind: 'pallet_rack', x: 24.2, y: 2.95 },
    { kind: 'pallet_rack', x: 20, y: 8 }, { kind: 'pallet_rack', x: 24.4, y: 8 },
    { kind: 'pallet_rack', x: 20, y: 12.4 }, { kind: 'pallet_rack', x: 24.4, y: 12.4 },
    { kind: 'pallet_rack', x: 12, y: 19.05, turn: 2 }, { kind: 'pallet_rack', x: 16.4, y: 19.05, turn: 2 },
    { kind: 'boxes', x: 9, y: 5.4 }, { kind: 'boxes', x: 29.8, y: 6 }, { kind: 'boxes', x: 29.8, y: 10 },
    { kind: 'sacks', x: 21, y: 17.2 }, { kind: 'sacks', x: 23, y: 17.6 }, { kind: 'sacks', x: 29.6, y: 17 },
    { kind: 'scale', x: 26, y: 17 },
    { kind: 'tree', x: 2, y: 4 }, { kind: 'tree', x: 2.4, y: 17 }, { kind: 'palm', x: 5, y: 20.6 },
    { kind: 'cart', x: 5.4, y: 6 },
    { kind: 'portal', x: 1.2, y: 10.5 },
  ],
  signs: [{ text: '← KEMBALI KE SEKOLAH', x: 2.8, y: 8.4, bg: '#1E3A8A' }],
  npcs: [
    { id: 'pak_darto', name: 'Pak Darto', x: 13, y: 6.8, facing: 's', interactId: 'npc_pak_darto' },
    {
      id: 'warga_3', name: 'Mas Yudi (Kuli)', x: 17.4, y: 10.4,
      patrol: [{ x: 17, y: 10.4 }, { x: 27.6, y: 10.4 }, { x: 27.6, y: 15 }, { x: 17, y: 15 }],
    },
  ],
  stations: [
    { id: 'npc_pak_darto', label: 'Pak Darto (Grosir)', action: 'Bicara dengan Pak Darto', x: 13, y: 8.3 },
    { id: 'obj_timbangan', label: 'Timbangan Grosir', action: 'Kemas Ulang Karung', x: 26, y: 16.4 },
    { id: 'portal_to_school', label: 'Jalan Kembali ke Sekolah', action: 'Kembali ke Sekolah', x: 1.2, y: 10.5 },
  ],
  queueSlots: [],
};

/** Where the player steps back onto the school road, clear of the portal. */
export const SCHOOL_RETURN = { x: 57.6, y: 15.5 };

/** Beside the bed, where every day begins. */
export const HOME_WAKE = { x: 5.9, y: 58.5 };

/** What a player would call the place they are standing in. */
export function placeName(map: MapId, px: number, py: number): string {
  if (map === 'wholesale') return 'Toko Pak Darto';
  const x = px / TILE_SIZE;
  const y = py / TILE_SIZE;
  const inside = SCHOOL_MAP.buildings.find(
    (b) => b.id === 'rumahku' && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h
  );
  if (inside) return 'Rumah';
  return y > 23.3 ? 'Kampung' : 'Sekolah';
}

/** The building whose roof covers this spot, if any. */
export function roofOver(map: WorldMap, px: number, py: number): Building | undefined {
  const x = px / TILE_SIZE;
  const y = py / TILE_SIZE;
  return map.buildings.find((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h);
}

export function getWorldMap(id: MapId): WorldMap {
  return id === 'school' ? SCHOOL_MAP : WHOLESALE_MAP;
}

export function toInteractable(
  map: WorldMap,
  s: WorldMap['stations'][number]
): InteractableInfo {
  return {
    id: s.id,
    label: s.label,
    actionLabel: s.action,
    map: map.id,
    x: s.x * TILE_SIZE,
    y: s.y * TILE_SIZE,
  };
}
