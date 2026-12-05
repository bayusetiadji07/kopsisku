import { InteractableInfo, MapId } from '../types/game';

export const TILE_SIZE = 32;

export interface MapRect {
  col: number;
  row: number;
  w: number;
  h: number;
  tile: string;
  solid?: boolean;
}

export interface MapProp {
  key: string;
  col: number;
  row: number;
  solid?: boolean;
  bodyW?: number;
  bodyH?: number;
  interactId?: InteractableInfo['id'];
}

export interface BuildingLabel {
  text: string;
  col: number;
  row: number;
  bg?: string;
}

export interface NpcSpawn {
  id: string;
  spriteKey: string;
  name: string;
  col: number;
  row: number;
  interactId?: InteractableInfo['id'];
  patrol?: { col: number; row: number }[];
  joinsBreakQueue?: boolean;
}

export interface WorldMapConfig {
  id: MapId;
  title: string;
  cols: number;
  rows: number;
  baseTile: string;
  rects: MapRect[];
  props: MapProp[];
  labels: BuildingLabel[];
  npcs: NpcSpawn[];
  interactables: InteractableInfo[];
  queueSlots: { x: number; y: number }[];
  defaultSpawn: { x: number; y: number };
}

export const SCHOOL_MAP: WorldMapConfig = {
  id: 'school',
  title: 'SMP Harapan Nusantara',
  cols: 36,
  rows: 26,
  baseTile: 'tile_grass',
  defaultSpawn: { x: 17.5 * TILE_SIZE, y: 21 * TILE_SIZE },
  rects: [
    // Courtyards & paths
    { col: 11, row: 9, w: 14, h: 13, tile: 'tile_paving' },
    { col: 16, row: 21, w: 4, h: 5, tile: 'tile_paving' },
    // Basketball / Upacara Court
    { col: 13, row: 12, w: 10, h: 8, tile: 'tile_court' },
    // Path to Kantin
    { col: 23, row: 9, w: 8, h: 3, tile: 'tile_paving' },
    // Asphalt road East toward Pak Darto
    { col: 25, row: 14, w: 11, h: 3, tile: 'tile_road' },
    { col: 26, row: 15, w: 9, h: 1, tile: 'tile_road_line' },

    // --- RUANG GURU (top-left) ---
    { col: 2, row: 3, w: 8, h: 5, tile: 'tile_floor_wood' },
    { col: 2, row: 2, w: 8, h: 1, tile: 'tile_roof_terracotta', solid: true },
    { col: 2, row: 3, w: 1, h: 5, tile: 'tile_wall_cream', solid: true },
    { col: 9, row: 3, w: 1, h: 5, tile: 'tile_wall_cream', solid: true },
    { col: 3, row: 3, w: 6, h: 1, tile: 'tile_wall_window', solid: true },
    { col: 2, row: 7, w: 3, h: 1, tile: 'tile_wall_cream', solid: true },
    { col: 7, row: 7, w: 3, h: 1, tile: 'tile_wall_cream', solid: true },

    // --- DERETAN KELAS (left) ---
    { col: 2, row: 10, w: 8, h: 10, tile: 'tile_floor_wood' },
    { col: 2, row: 9, w: 8, h: 1, tile: 'tile_roof_terracotta', solid: true },
    { col: 2, row: 10, w: 1, h: 10, tile: 'tile_wall_cream', solid: true },
    { col: 2, row: 19, w: 8, h: 1, tile: 'tile_wall_cream', solid: true },
    { col: 3, row: 14, w: 6, h: 1, tile: 'tile_wall_cream', solid: true },
    // East wall of classrooms with doors at row 12 and 17
    { col: 9, row: 10, w: 1, h: 2, tile: 'tile_wall_window', solid: true },
    { col: 9, row: 13, w: 1, h: 3, tile: 'tile_wall_window', solid: true },
    { col: 9, row: 18, w: 1, h: 2, tile: 'tile_wall_cream', solid: true },

    // --- KOPERASI SEKOLAH (top-center) ---
    { col: 13, row: 3, w: 11, h: 7, tile: 'tile_floor_koperasi' },
    { col: 13, row: 2, w: 11, h: 1, tile: 'tile_roof_green', solid: true },
    { col: 13, row: 3, w: 1, h: 7, tile: 'tile_wall_cream', solid: true },
    { col: 23, row: 3, w: 1, h: 7, tile: 'tile_wall_cream', solid: true },
    { col: 14, row: 3, w: 9, h: 1, tile: 'tile_wall_window', solid: true },
    // Wide open doorway at rows 9, cols 17..20
    { col: 13, row: 9, w: 4, h: 1, tile: 'tile_wall_cream', solid: true },
    { col: 21, row: 9, w: 3, h: 1, tile: 'tile_wall_cream', solid: true },

    // --- KANTIN (top-right) ---
    { col: 26, row: 3, w: 8, h: 6, tile: 'tile_floor_kantin' },
    { col: 26, row: 2, w: 8, h: 1, tile: 'tile_roof_terracotta', solid: true },
    { col: 26, row: 3, w: 1, h: 6, tile: 'tile_wall_cream', solid: true },
    { col: 33, row: 3, w: 1, h: 6, tile: 'tile_wall_cream', solid: true },
    { col: 27, row: 3, w: 6, h: 1, tile: 'tile_wall_window', solid: true },
    { col: 26, row: 8, w: 2, h: 1, tile: 'tile_wall_cream', solid: true },
    { col: 32, row: 8, w: 2, h: 1, tile: 'tile_wall_cream', solid: true },

    // --- PAGAR GERBANG SELATAN ---
    { col: 0, row: 23, w: 16, h: 1, tile: 'tile_fence', solid: true },
    { col: 20, row: 23, w: 16, h: 1, tile: 'tile_fence', solid: true },
  ],
  props: [
    // Flagpole north of court
    { key: 'prop_flagpole', col: 18, row: 11.2, solid: true, bodyW: 20, bodyH: 14 },

    // Classroom & Ruang Guru desks
    { key: 'prop_desk', col: 5.5, row: 5, solid: true },
    { key: 'prop_desk', col: 4.5, row: 11.5, solid: true },
    { key: 'prop_desk', col: 6.5, row: 11.5, solid: true },
    { key: 'prop_desk', col: 4.5, row: 16.5, solid: true },
    { key: 'prop_desk', col: 6.5, row: 16.5, solid: true },

    // Koperasi interior (Cashier, Price Board, 3 Shelves)
    {
      key: 'prop_kasir',
      col: 15.5,
      row: 5.3,
      solid: true,
      bodyW: 56,
      bodyH: 22,
      interactId: 'obj_kasir',
    },
    {
      key: 'prop_papan_harga',
      col: 18.5,
      row: 4.1,
      solid: true,
      bodyW: 28,
      bodyH: 20,
      interactId: 'obj_papan_harga',
    },
    {
      key: 'prop_shelf_empty',
      col: 20.5,
      row: 4.8,
      solid: true,
      bodyW: 40,
      bodyH: 22,
      interactId: 'obj_rak_tulis',
    },
    {
      key: 'prop_shelf_empty',
      col: 22,
      row: 6.5,
      solid: true,
      bodyW: 40,
      bodyH: 22,
      interactId: 'obj_rak_snack',
    },
    {
      key: 'prop_shelf_empty',
      col: 20.5,
      row: 7.8,
      solid: true,
      bodyW: 40,
      bodyH: 22,
      interactId: 'obj_rak_atribut',
    },

    // Kantin tables
    { key: 'prop_canteen_table', col: 28.5, row: 5.5, solid: true, bodyW: 56, bodyH: 24 },
    { key: 'prop_canteen_table', col: 31.2, row: 5.5, solid: true, bodyW: 56, bodyH: 24 },

    // School yard benches & trees
    { key: 'prop_bench', col: 11.5, row: 13.5, solid: true, bodyW: 42, bodyH: 16 },
    { key: 'prop_bench', col: 11.5, row: 17, solid: true, bodyW: 42, bodyH: 16 },
    { key: 'prop_bench', col: 24.5, row: 12, solid: true, bodyW: 42, bodyH: 16 },

    { key: 'prop_tree', col: 1.2, row: 1.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 11.2, row: 3.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 24.8, row: 3.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 34.5, row: 10.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 4, row: 21.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 13, row: 21.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 23, row: 21.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 31, row: 21.5, solid: true, bodyW: 24, bodyH: 20 },

    { key: 'prop_bush', col: 15, row: 22.4, solid: true },
    { key: 'prop_bush', col: 21, row: 22.4, solid: true },

    // Portal mat to Toko Grosir Pak Darto
    {
      key: 'prop_portal',
      col: 34.5,
      row: 15.5,
      solid: false,
      interactId: 'portal_to_wholesale',
    },
  ],
  labels: [
    { text: 'RUANG GURU', col: 6, row: 2.3, bg: '#78350F' },
    { text: 'KELAS 7A · 7B', col: 6, row: 9.3, bg: '#78350F' },
    { text: 'KOPERASI SEKOLAH', col: 18.5, row: 2.3, bg: '#0F766E' },
    { text: 'KANTIN', col: 30, row: 2.3, bg: '#B45309' },
    { text: 'GERBANG SMP HARAPAN', col: 18, row: 24.5, bg: '#1E3A8A' },
    { text: 'KE TOKO GROSIR →', col: 32.2, row: 13.4, bg: '#D97706' },
  ],
  npcs: [
    {
      id: 'bu_rahma',
      spriteKey: 'bu_rahma',
      name: 'Bu Rahma',
      col: 15.5,
      row: 10.3,
      interactId: 'npc_bu_rahma',
    },
    {
      id: 'sari',
      spriteKey: 'sari',
      name: 'Sari',
      col: 16.8,
      row: 4.7,
      interactId: 'npc_sari',
      // Short beat behind the counter. She kept her post all game before
      // this, which read as scenery rather than a shop assistant.
      patrol: [
        { col: 16.8, row: 4.7 },
        { col: 15.6, row: 4.7 },
      ],
    },
    {
      id: 'dimas',
      spriteKey: 'dimas',
      name: 'Dimas (OSIS)',
      col: 13.5,
      row: 15.5,
      interactId: 'npc_dimas',
      // OSIS on duty walks the yard rather than standing in one spot.
      patrol: [
        { col: 13.5, row: 15.5 },
        { col: 13.5, row: 17.8 },
        { col: 15.2, row: 17.8 },
      ],
    },
    {
      id: 'siswa_1',
      spriteKey: 'siswa_1',
      name: 'Riko',
      col: 16,
      row: 14,
      joinsBreakQueue: true,
      patrol: [
        { col: 16, row: 14 },
        { col: 21, row: 14 },
        { col: 21, row: 18 },
        { col: 16, row: 18 },
      ],
    },
    {
      id: 'siswa_2',
      spriteKey: 'siswa_2',
      name: 'Nabila',
      col: 10.6,
      row: 12,
      joinsBreakQueue: true,
      patrol: [
        { col: 10.6, row: 12 },
        { col: 10.6, row: 18 },
        { col: 14, row: 18 },
      ],
    },
    {
      id: 'siswa_3',
      spriteKey: 'siswa_3',
      name: 'Bagus',
      col: 28,
      row: 9.8,
      joinsBreakQueue: true,
      patrol: [
        { col: 28, row: 9.8 },
        { col: 24, row: 10.5 },
        { col: 24, row: 15 },
      ],
    },
    {
      id: 'siswa_4',
      spriteKey: 'siswa_4',
      name: 'Maya',
      col: 20,
      row: 16,
      joinsBreakQueue: true,
      patrol: [
        { col: 20, row: 16 },
        { col: 15, row: 16 },
        { col: 15, row: 12.5 },
      ],
    },
  ],
  queueSlots: [
    { x: 15.5 * TILE_SIZE, y: 6.7 * TILE_SIZE },
    { x: 15.5 * TILE_SIZE, y: 7.7 * TILE_SIZE },
    { x: 15.5 * TILE_SIZE, y: 8.7 * TILE_SIZE },
    { x: 16.6 * TILE_SIZE, y: 8.7 * TILE_SIZE },
  ],
  interactables: [
    {
      id: 'npc_bu_rahma',
      label: 'Bu Rahma',
      actionLabel: 'Bicara Bu Rahma',
      map: 'school',
      x: 15.5 * TILE_SIZE,
      y: 10.3 * TILE_SIZE,
    },
    {
      id: 'npc_sari',
      label: 'Sari',
      actionLabel: 'Bicara Sari',
      map: 'school',
      x: 16.8 * TILE_SIZE,
      y: 4.7 * TILE_SIZE,
    },
    {
      id: 'npc_dimas',
      label: 'Dimas (Ketua OSIS)',
      actionLabel: 'Bicara Dimas',
      map: 'school',
      x: 13.5 * TILE_SIZE,
      y: 15.5 * TILE_SIZE,
    },
    {
      id: 'obj_kasir',
      label: 'Meja Kasir Koperasi',
      actionLabel: 'Buka Meja Kasir',
      map: 'school',
      x: 15.5 * TILE_SIZE,
      y: 5.5 * TILE_SIZE,
    },
    {
      id: 'obj_papan_harga',
      label: 'Papan Harga',
      actionLabel: 'Periksa Papan Harga',
      map: 'school',
      x: 18.5 * TILE_SIZE,
      y: 4.3 * TILE_SIZE,
    },
    {
      id: 'obj_rak_tulis',
      label: 'Rak Alat Tulis',
      actionLabel: 'Periksa Rak Alat Tulis',
      map: 'school',
      x: 20.5 * TILE_SIZE,
      y: 5.0 * TILE_SIZE,
    },
    {
      id: 'obj_rak_snack',
      label: 'Rak Camilan',
      actionLabel: 'Periksa Rak Camilan',
      map: 'school',
      x: 22 * TILE_SIZE,
      y: 6.7 * TILE_SIZE,
    },
    {
      id: 'obj_rak_atribut',
      label: 'Rak Atribut',
      actionLabel: 'Periksa Rak Atribut',
      map: 'school',
      x: 20.5 * TILE_SIZE,
      y: 8.0 * TILE_SIZE,
    },
    {
      id: 'portal_to_wholesale',
      label: 'Jalan ke Toko Grosir Pak Darto',
      actionLabel: 'Ke Toko Pak Darto',
      map: 'school',
      x: 34.5 * TILE_SIZE,
      y: 15.5 * TILE_SIZE,
    },
  ],
};

export const WHOLESALE_MAP: WorldMapConfig = {
  id: 'wholesale',
  title: 'Toko Grosir Pak Darto',
  cols: 20,
  rows: 15,
  baseTile: 'tile_grass',
  defaultSpawn: { x: 3.2 * TILE_SIZE, y: 7.5 * TILE_SIZE },
  rects: [
    // Asphalt road from school
    { col: 0, row: 6, w: 6, h: 3, tile: 'tile_road' },
    { col: 0, row: 7, w: 5, h: 1, tile: 'tile_road_line' },
    // Wholesale warehouse floor
    { col: 6, row: 2, w: 12, h: 10, tile: 'tile_floor_wholesale' },
    // Roof & walls
    { col: 6, row: 1, w: 12, h: 1, tile: 'tile_roof_terracotta', solid: true },
    { col: 7, row: 2, w: 10, h: 1, tile: 'tile_wall_window', solid: true },
    { col: 17, row: 2, w: 1, h: 10, tile: 'tile_wall_cream', solid: true },
    { col: 6, row: 11, w: 12, h: 1, tile: 'tile_wall_cream', solid: true },
    // West entrance open at rows 6..8
    { col: 6, row: 2, w: 1, h: 4, tile: 'tile_wall_cream', solid: true },
    { col: 6, row: 9, w: 1, h: 3, tile: 'tile_wall_cream', solid: true },
  ],
  props: [
    { key: 'prop_boxes', col: 9, row: 4, solid: true, bodyW: 36, bodyH: 28 },
    { key: 'prop_boxes', col: 11, row: 4, solid: true, bodyW: 36, bodyH: 28 },
    { key: 'prop_sacks', col: 15, row: 4.5, solid: true, bodyW: 32, bodyH: 24 },
    { key: 'prop_sacks', col: 15, row: 9.5, solid: true, bodyW: 32, bodyH: 24 },
    { key: 'prop_boxes', col: 9.5, row: 9.5, solid: true, bodyW: 36, bodyH: 28 },
    { key: 'prop_kasir', col: 13.5, row: 6.5, solid: true, bodyW: 56, bodyH: 22 },
    { key: 'prop_tree', col: 2, row: 2.5, solid: true, bodyW: 24, bodyH: 20 },
    { key: 'prop_tree', col: 3.5, row: 12, solid: true, bodyW: 24, bodyH: 20 },
    {
      key: 'prop_portal',
      col: 1.5,
      row: 7.5,
      solid: false,
      interactId: 'portal_to_school',
    },
  ],
  labels: [
    { text: 'TOKO GROSIR PAK DARTO', col: 12, row: 1.3, bg: '#B45309' },
    { text: '← KEMBALI KE SEKOLAH', col: 2.8, row: 5.2, bg: '#1E3A8A' },
  ],
  npcs: [
    {
      id: 'pak_darto',
      spriteKey: 'pak_darto',
      name: 'Pak Darto',
      col: 12.2,
      row: 6.8,
      interactId: 'npc_pak_darto',
    },
  ],
  queueSlots: [],
  interactables: [
    {
      id: 'npc_pak_darto',
      label: 'Pak Darto (Grosir)',
      actionLabel: 'Bicara Pak Darto',
      map: 'wholesale',
      x: 12.2 * TILE_SIZE,
      y: 6.8 * TILE_SIZE,
    },
    {
      id: 'portal_to_school',
      label: 'Jalan Kembali ke Sekolah',
      actionLabel: 'Kembali ke Sekolah',
      map: 'wholesale',
      x: 1.5 * TILE_SIZE,
      y: 7.5 * TILE_SIZE,
    },
  ],
};

export function getMapConfig(id: MapId): WorldMapConfig {
  return id === 'school' ? SCHOOL_MAP : WHOLESALE_MAP;
}
