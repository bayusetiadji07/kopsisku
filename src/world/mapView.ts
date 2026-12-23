import { InteractableType, MapId } from '../types/game';
import { GroundKind, TILE_SIZE, WorldMap, getWorldMap } from './mapData';
import type { WorldSim } from './simulation';

/** The world seen from above, for the mini map and the full map. */

const GROUND: Record<GroundKind, string> = {
  paving: '#D9CBB0', court: '#C9825F', road: '#8E8A83', soil: '#B48A5A', water: '#6FB7C9', sand: '#DCC38F',
  wood: '#C99C6A', tile: '#E8DFCE', terrazzo: '#E3D8C6', grass: '#9CC978', track: '#C4694A', concrete: '#C6C1B6',
};
const LAWN = '#8FBF6B';
const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const DETAIL = 8;
const drawn = new Map<MapId, HTMLCanvasElement>();

/** Ground, houses and trees never move, so they are painted once. */
function backdrop(map: WorldMap): HTMLCanvasElement {
  const ready = drawn.get(map.id);
  if (ready) return ready;
  const canvas = document.createElement('canvas');
  canvas.width = map.cols * DETAIL;
  canvas.height = map.rows * DETAIL;
  const g = canvas.getContext('2d')!;
  g.scale(DETAIL, DETAIL);
  g.fillStyle = LAWN;
  g.fillRect(0, 0, map.cols, map.rows);
  for (const q of map.grounds) {
    g.fillStyle = GROUND[q.kind];
    g.fillRect(q.x, q.y, q.w, q.h);
  }
  g.strokeStyle = 'rgba(62,39,35,.55)';
  g.lineWidth = 0.28;
  for (const f of map.fences) {
    g.beginPath();
    g.moveTo(f.x1, f.y1);
    g.lineTo(f.x2, f.y2);
    g.stroke();
  }
  for (const b of map.buildings) {
    g.fillStyle = css(b.roof);
    g.globalAlpha = b.closed ? 1 : 0.78;
    g.fillRect(b.x, b.y, b.w, b.h);
    g.globalAlpha = 1;
    g.strokeStyle = '#3E2723';
    g.lineWidth = 0.4;
    g.strokeRect(b.x, b.y, b.w, b.h);
    // A gap in the outline is a way in
    g.fillStyle = '#FFF6DF';
    for (const d of b.doors) {
      if (d.side === 'n' || d.side === 's') g.fillRect(d.from, (d.side === 'n' ? b.y : b.y + b.h) - 0.35, d.to - d.from, 0.7);
      else g.fillRect((d.side === 'w' ? b.x : b.x + b.w) - 0.35, d.from, 0.7, d.to - d.from);
    }
  }
  g.fillStyle = '#4F8A3C';
  for (const p of map.props) {
    if (p.kind !== 'tree' && p.kind !== 'palm') continue;
    g.beginPath();
    g.arc(p.x, p.y, 0.85, 0, Math.PI * 2);
    g.fill();
  }
  drawn.set(map.id, canvas);
  return canvas;
}

export interface Place {
  id: InteractableType;
  label: string;
  x: number;
  y: number;
}

/** Labels for the full map; tapping one leads the way there. */
export const PLACES: Record<MapId, Place[]> = {
  school: [
    { id: 'obj_kasir', label: 'Koperasi', x: 18.5, y: 6 },
    { id: 'npc_bu_tini', label: 'Kantin', x: 30.5, y: 5.5 },
    { id: 'obj_gudang', label: 'Gudang', x: 41, y: 5.5 },
    { id: 'obj_pojok_baca', label: 'Perpustakaan', x: 54, y: 6.5 },
    { id: 'npc_bu_nila', label: 'Kelas', x: 6, y: 14.5 },
    { id: 'obj_bangku_sekolah', label: 'Halaman', x: 18, y: 16 },
    { id: 'obj_papan_impian', label: 'Impian', x: 13.6, y: 11.6 },
    { id: 'obj_papan_hitung', label: 'Hitung cepat', x: 25.5, y: 11.2 },
    { id: 'npc_bu_ijah', label: 'Warung', x: 10, y: 33 },
    { id: 'npc_bang_jali', label: 'Pasar', x: 51, y: 36 },
    { id: 'obj_kasur', label: 'Rumah', x: 10.5, y: 55.5 },
    { id: 'obj_musala', label: 'Musala', x: 23, y: 54.5 },
    { id: 'npc_pak_joko', label: 'Lapangan', x: 37, y: 56 },
    { id: 'npc_pak_rt', label: 'Balai warga', x: 53, y: 55 },
    { id: 'portal_to_wholesale', label: 'Ke grosir', x: 54.5, y: 15.5 },
  ],
  wholesale: [
    { id: 'npc_pak_darto', label: 'Pak Darto', x: 19, y: 9 },
    { id: 'portal_to_school', label: 'Ke sekolah', x: 5, y: 14 },
  ],
};

const GUIDE = '#F59E0B';

/**
 * Paint the world as it is now. With `span`, follow the player at that many
 * tiles across; without it, fit the whole map.
 */
export function drawMap(g: CanvasRenderingContext2D, sim: WorldSim, w: number, h: number, now: number, span?: number) {
  const { map, player, npcs } = sim;
  const cx = player.x / TILE_SIZE;
  const cy = player.y / TILE_SIZE;
  const k = span ? w / span : Math.min(w / map.cols, h / map.rows);
  const ox = span ? w / 2 - cx * k : (w - map.cols * k) / 2;
  const oy = span ? h / 2 - cy * k : (h - map.rows * k) / 2;
  const at = (px: number, py: number) => [(px / TILE_SIZE) * k + ox, (py / TILE_SIZE) * k + oy] as const;
  const r = Math.max(2.2, Math.min(5, k * 0.42));

  g.fillStyle = '#7FAE5E';
  g.fillRect(0, 0, w, h);
  g.imageSmoothingEnabled = true;
  g.drawImage(backdrop(map), ox, oy, map.cols * k, map.rows * k);

  for (const n of npcs) {
    if (n.absent || !n.spawn.name) continue;
    const [x, y] = at(n.x, n.y);
    g.beginPath();
    g.arc(x, y, n.spawn.roams ? r * 0.72 : r, 0, Math.PI * 2);
    g.fillStyle = n.spawn.roams ? '#FFFFFF' : '#1D4ED8';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = n.spawn.roams ? 'rgba(44,30,24,.6)' : '#FFFFFF';
    g.stroke();
    if (n.spawn.interactId && (sim.bridge.askers?.includes(n.spawn.interactId) || sim.bridge.tellers?.includes(n.spawn.interactId))) {
      g.beginPath();
      g.arc(x, y - r - 5, 6, 0, Math.PI * 2);
      g.fillStyle = '#FBBF24';
      g.fill();
      g.strokeStyle = '#3E2723';
      g.stroke();
      g.fillStyle = '#3E2723';
      g.font = '800 10px "Plus Jakarta Sans", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('!', x, y - r - 4.5);
    }
  }

  const goal = sim.questPoint();
  if (goal) {
    let [x, y] = at(goal.x, goal.y);
    const edge = 10;
    // Out of sight: hold it on the rim, in the direction to go
    x = Math.max(edge, Math.min(w - edge, x));
    y = Math.max(edge, Math.min(h - edge, y));
    const pulse = 1 + 0.18 * Math.sin(now / 220);
    g.beginPath();
    g.arc(x, y, 6.5 * pulse, 0, Math.PI * 2);
    g.fillStyle = GUIDE;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#3E2723';
    g.stroke();
    g.beginPath();
    g.arc(x, y, 2, 0, Math.PI * 2);
    g.fillStyle = '#3E2723';
    g.fill();
  }

  // The player, pointing the way they face. Heading 0 looks south.
  const [px, py] = at(player.x, player.y);
  g.save();
  g.translate(px, py);
  g.rotate(Math.PI - player.heading);
  g.beginPath();
  g.moveTo(0, -8.5);
  g.lineTo(6, 6.5);
  g.lineTo(0, 3.2);
  g.lineTo(-6, 6.5);
  g.closePath();
  g.fillStyle = '#DC2626';
  g.fill();
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.strokeStyle = '#FFFFFF';
  g.stroke();
  g.restore();
}

export const mapAspect = (id: MapId) => getWorldMap(id).cols / getWorldMap(id).rows;
export const mapSize = (id: MapId) => getWorldMap(id);
