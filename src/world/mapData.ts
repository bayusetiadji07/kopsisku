import { InteractableInfo, InteractableType, MapId } from '../types/game';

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
  | 'portal';

export interface Prop {
  kind: PropKind;
  x: number;
  y: number;
  /** Quarter turns; 0 faces south. */
  turn?: 0 | 1 | 2 | 3;
  /** Which stock a shelf displays. */
  stockKey?: 'alatTulis' | 'snack' | 'atribut';
  tint?: number;
}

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
  title: 'SMP Harapan Nusantara',
  cols: 62,
  rows: 46,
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
    { kind: 'water', x: 1, y: 40, w: 12, h: 5 },
    { kind: 'water', x: 14, y: 40, w: 12, h: 5 },
    { kind: 'water', x: 27, y: 40, w: 12, h: 5 },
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
      partitions: [{ x1: 2, y1: 14.5, x2: 10, y2: 14.5 }],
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
    { kind: 'palm', x: 2.5, y: 32 }, { kind: 'palm', x: 16.5, y: 36 }, { kind: 'palm', x: 28.5, y: 38 },
    { kind: 'palm', x: 39, y: 33 }, { kind: 'palm', x: 40, y: 44 }, { kind: 'palm', x: 60.8, y: 43.6 },
    { kind: 'tree', x: 3, y: 37.5 }, { kind: 'tree', x: 18.5, y: 38.4 }, { kind: 'tree', x: 38.6, y: 38 },
    { kind: 'lamp', x: 14.6, y: 29 }, { kind: 'lamp', x: 28.5, y: 29 }, { kind: 'lamp', x: 40, y: 29 },
    // Pasar pagi
    { kind: 'market_stall', x: 44.5, y: 32.5, tint: 0xdc2626 }, { kind: 'market_stall', x: 50, y: 32.5, tint: 0x16a34a },
    { kind: 'market_stall', x: 55.5, y: 32.5, tint: 0xf59e0b }, { kind: 'market_stall', x: 44.5, y: 38.5, tint: 0x2563eb, turn: 2 },
    { kind: 'market_stall', x: 50, y: 38.5, tint: 0x7c3aed, turn: 2 }, { kind: 'market_stall', x: 55.5, y: 38.5, tint: 0xdb2777, turn: 2 },
    { kind: 'sacks', x: 59, y: 35 }, { kind: 'boxes', x: 42, y: 35.5 },
    { kind: 'portal', x: 60.4, y: 15.5 },
  ],
  signs: [
    { text: 'SMP HARAPAN NUSANTARA', x: 18, y: 23.3, bg: '#1E3A8A' },
    { text: 'KE GROSIR PAK DARTO →', x: 58.6, y: 13.3, bg: '#D97706' },
    { text: 'KEBUN SEKOLAH', x: 43, y: 18.5, bg: '#3F6212' },
    { text: 'PARKIR SEPEDA', x: 54, y: 17.7, bg: '#475569' },
    { text: 'PASAR PAGI', x: 50, y: 29.6, bg: '#B91C1C' },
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
      id: 'siswa_1', name: 'Riko', x: 16, y: 14, joinsBreakQueue: true,
      patrol: [{ x: 16, y: 14 }, { x: 21, y: 14 }, { x: 21, y: 18 }, { x: 16, y: 18 }],
    },
    {
      id: 'siswa_2', name: 'Nabila', x: 10.7, y: 12, joinsBreakQueue: true,
      patrol: [{ x: 10.7, y: 12 }, { x: 12.4, y: 20.8 }, { x: 19, y: 20.8 }],
    },
    {
      id: 'siswa_3', name: 'Bagus', x: 28, y: 10.6, joinsBreakQueue: true,
      patrol: [{ x: 28, y: 10.6 }, { x: 34, y: 10.6 }, { x: 25, y: 11 }],
    },
    {
      id: 'siswa_4', name: 'Maya', x: 20, y: 16, joinsBreakQueue: true,
      patrol: [{ x: 20, y: 16 }, { x: 15, y: 16 }, { x: 15, y: 12.6 }],
    },
    {
      id: 'siswa_5', name: 'Tono', x: 32, y: 15.5,
      patrol: [{ x: 29, y: 15.6 }, { x: 45, y: 15.6 }, { x: 43, y: 21 }],
    },
    {
      id: 'siswa_6', name: 'Ayu', x: 54, y: 9.6,
      patrol: [{ x: 54, y: 9.6 }, { x: 54, y: 5 }, { x: 50.4, y: 5 }],
    },
    {
      id: 'warga_1', name: 'Pak RT', x: 22, y: 26.6,
      patrol: [{ x: 5, y: 26.6 }, { x: 38, y: 26.6 }],
    },
    {
      id: 'warga_2', name: 'Bu Wati', x: 47, y: 35.5,
      patrol: [{ x: 44.5, y: 35.4 }, { x: 55.5, y: 35.4 }, { x: 50, y: 30.4 }],
    },
  ],
  stations: [
    { id: 'npc_bu_rahma', label: 'Bu Rahma', action: 'Bicara dengan Bu Rahma', x: 15.4, y: 11 },
    { id: 'npc_sari', label: 'Sari', action: 'Bicara dengan Sari', x: 16.4, y: 4 },
    { id: 'npc_dimas', label: 'Dimas (Ketua OSIS)', action: 'Bicara dengan Dimas', x: 13.5, y: 15.5 },
    { id: 'npc_bu_tini', label: 'Bu Tini (Kantin)', action: 'Bantu Resep Bu Tini', x: 30.5, y: 4.3 },
    { id: 'npc_pak_budi', label: 'Pak Budi (Perpustakaan)', action: 'Baca Data dengan Pak Budi', x: 57.6, y: 5.4 },
    { id: 'npc_bu_ijah', label: 'Bu Ijah (Warung)', action: 'Atur Harga dengan Bu Ijah', x: 9.6, y: 33.2 },
    { id: 'npc_bang_jali', label: 'Bang Jali (Pasar)', action: 'Tawar-menawar dengan Bang Jali', x: 50, y: 32.7 },
    { id: 'obj_kasir', label: 'Meja Kasir Koperasi', action: 'Buka Meja Kasir', x: 15.5, y: 5.6 },
    { id: 'obj_papan_harga', label: 'Papan Harga', action: 'Periksa Papan Harga', x: 18, y: 3 },
    { id: 'obj_rak_tulis', label: 'Rak Alat Tulis', action: 'Periksa Rak Alat Tulis', x: 21.4, y: 3.3 },
    { id: 'obj_rak_snack', label: 'Rak Camilan', action: 'Periksa Rak Camilan', x: 22.7, y: 6 },
    { id: 'obj_rak_atribut', label: 'Rak Atribut', action: 'Periksa Rak Atribut', x: 22.4, y: 8.7 },
    { id: 'obj_buku_utang', label: 'Buku Utang', action: 'Buka Buku Utang', x: 14.5, y: 8.2 },
    { id: 'obj_gudang', label: 'HP Pesanan Stok', action: 'Pesan Stok lewat HP', x: 43.6, y: 5.4 },
    { id: 'obj_kebun', label: 'Kebun Sekolah', action: 'Hitung Panen Kebun', x: 43, y: 20.4 },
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
