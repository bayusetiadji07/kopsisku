import Phaser from 'phaser';
import { UNIFORM_OPTIONS } from '../data/storyData';
import { PlayerGender, UniformId } from '../types/game';

interface CharPalette {
  skin: number;
  hair: number;
  shirt: number;
  bottom: number;
  accent: number;
  hijab?: number;
  peci?: boolean;
  glasses?: boolean;
  female?: boolean;
}

const CHARACTER_PALETTES: Record<string, CharPalette> = {
  bu_rahma: {
    skin: 0xf1c29b,
    hair: 0x2c1e18,
    shirt: 0x9a6b4c, // batik cokelat guru
    bottom: 0x4a3123,
    accent: 0xfde68a,
    hijab: 0xd97706, // kerudung mustard hangat
  },
  pak_darto: {
    skin: 0xe2ab82,
    hair: 0x4b5563,
    shirt: 0x2563eb, // kemeja kotak biru
    bottom: 0x374151,
    accent: 0xfbbf24,
    peci: true,
  },
  dimas: {
    skin: 0xe9b58e,
    hair: 0x1f2937,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0xdc2626, // selempang/pin OSIS merah
  },
  sari: {
    skin: 0xf4c7a1,
    hair: 0x3b2314,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0x10b981, // pita / tanda bendahara hijau
    glasses: true,
  },
  siswa_1: {
    skin: 0xe6b18a,
    hair: 0x111827,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0x3b82f6,
  },
  siswa_2: {
    skin: 0xf5caa6,
    hair: 0x451a03,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0xf59e0b,
    hijab: 0xf8fafc,
  },
  siswa_3: {
    skin: 0xdba077,
    hair: 0x1f2937,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0x14b8a6,
  },
  siswa_4: {
    skin: 0xf2c19c,
    hair: 0x292524,
    shirt: 0xf8fafc,
    bottom: 0x1e3a8a,
    accent: 0xef4444,
  },
};

function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
  forceRecreate = false
) {
  if (scene.textures.exists(key)) {
    if (!forceRecreate) return;
    scene.textures.remove(key);
  }
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

export function generatePlayerSprites(
  scene: Phaser.Scene,
  uniformId: UniformId,
  gender: PlayerGender = 'female'
) {
  const opt = UNIFORM_OPTIONS.find((u) => u.id === uniformId) ?? UNIFORM_OPTIONS[0];
  const palette: CharPalette = {
    skin: 0xf2c29b,
    hair: 0x261a14,
    shirt: opt.shirtNum,
    bottom: opt.bottomNum,
    accent: opt.accentNum,
    female: gender === 'female',
  };
  generateCharacterVariants(scene, 'player', palette, true);
}

function generateCharacterVariants(
  scene: Phaser.Scene,
  id: string,
  p: CharPalette,
  force = false
) {
  const dirs = ['down', 'up', 'left', 'right'] as const;
  for (const dir of dirs) {
    for (let frame = 0; frame < 2; frame++) {
      const key = `char_${id}_${dir}_${frame}`;
      makeTex(
        scene,
        key,
        32,
        40,
        (g) => {
          const bob = frame === 1 ? -1 : 0;
          const legOffset = frame === 1 ? 2 : 0;

          // Ground shadow
          g.fillStyle(0x1c1411, 0.25);
          g.fillEllipse(16, 36, 18, 7);

          // Legs / shoes
          g.fillStyle(0x1f2937, 1);
          if (dir === 'left' || dir === 'right') {
            g.fillRect(13 - legOffset, 30, 4, 6);
            g.fillRect(16 + legOffset, 30, 4, 6);
          } else {
            g.fillRect(10, 30 - (frame === 1 ? 1 : 0), 5, 6);
            g.fillRect(17, 30 + (frame === 1 ? 0 : 1), 5, 6);
          }

          // Skirt/Pants (bottom)
          g.fillStyle(p.bottom, 1);
          if (p.female) {
            g.fillRect(8, 25 + bob, 16, 7);
          } else {
            g.fillRect(9, 25 + bob, 6, 7);
            g.fillRect(17, 25 + bob, 6, 7);
            g.fillRect(9, 25 + bob, 14, 3);
          }

          // Shirt / Torso
          g.fillStyle(p.shirt, 1);
          g.fillRect(8, 16 + bob, 16, 10);
          // Subtle shirt shading
          g.fillStyle(0x000000, 0.1);
          g.fillRect(8, 24 + bob, 16, 2);

          // Accent (tie / vest stripe / OSIS sash)
          g.fillStyle(p.accent, 1);
          if (dir === 'down') {
            g.fillRect(14, 17 + bob, 4, 7);
          } else if (dir === 'left') {
            g.fillRect(9, 17 + bob, 3, 6);
          } else if (dir === 'right') {
            g.fillRect(20, 17 + bob, 3, 6);
          }

          // Arms
          g.fillStyle(p.shirt, 1);
          const armSwing = frame === 1 ? 1 : -1;
          if (dir === 'down' || dir === 'up') {
            g.fillRect(5, 17 + bob + armSwing, 3, 7);
            g.fillRect(24, 17 + bob - armSwing, 3, 7);
            g.fillStyle(p.skin, 1);
            g.fillRect(5, 23 + bob + armSwing, 3, 2);
            g.fillRect(24, 23 + bob - armSwing, 3, 2);
          } else {
            g.fillRect(14 + armSwing, 17 + bob, 4, 7);
            g.fillStyle(p.skin, 1);
            g.fillRect(14 + armSwing, 23 + bob, 4, 2);
          }

          // Head
          g.fillStyle(p.skin, 1);
          g.fillRoundedRect(8, 4 + bob, 16, 13, 4);

          // Hair / Hijab / Peci
          if (p.hijab) {
            g.fillStyle(p.hijab, 1);
            g.fillRoundedRect(7, 3 + bob, 18, 14, 5);
            if (dir !== 'up') {
              g.fillStyle(p.skin, 1);
              g.fillRoundedRect(10, 7 + bob, 12, 9, 3);
            }
          } else {
            g.fillStyle(p.hair, 1);
            if (dir === 'up') {
              g.fillRoundedRect(7, 3 + bob, 18, p.female ? 16 : 13, 4);
              if (p.female) {
                g.fillStyle(p.accent, 1);
                g.fillRect(13, 12 + bob, 6, 2);
              }
            } else {
              g.fillRoundedRect(7, 3 + bob, 18, 6, 3);
              if (p.female) {
                g.fillRect(6, 6 + bob, 4, 11);
                g.fillRect(22, 6 + bob, 4, 11);
                g.fillStyle(p.accent, 1);
                g.fillRect(21, 5 + bob, 3, 2);
              } else {
                g.fillRect(7, 6 + bob, 3, 5);
                g.fillRect(22, 6 + bob, 3, 5);
              }
            }
            if (p.peci) {
              g.fillStyle(0x1c1917, 1);
              g.fillRect(9, 1 + bob, 14, 5);
            }
          }

          // Face eyes
          if (dir === 'down') {
            g.fillStyle(0x1c1411, 1);
            g.fillRect(11, 10 + bob, 2, 3);
            g.fillRect(19, 10 + bob, 2, 3);
            if (p.glasses) {
              g.lineStyle(1, 0x334155, 1);
              g.strokeRect(10, 9 + bob, 4, 4);
              g.strokeRect(18, 9 + bob, 4, 4);
            }
          } else if (dir === 'left') {
            g.fillStyle(0x1c1411, 1);
            g.fillRect(10, 10 + bob, 2, 3);
          } else if (dir === 'right') {
            g.fillStyle(0x1c1411, 1);
            g.fillRect(20, 10 + bob, 2, 3);
          }
        },
        force
      );
    }
  }
}

export function generateAllWorldTextures(
  scene: Phaser.Scene,
  uniformId: UniformId,
  gender: PlayerGender = 'female'
) {
  // 1. Characters
  generatePlayerSprites(scene, uniformId, gender);
  Object.entries(CHARACTER_PALETTES).forEach(([id, palette]) => {
    generateCharacterVariants(scene, id, palette);
  });

  // 2. Terrain tiles (32x32)
  makeTex(scene, 'tile_grass', 32, 32, (g) => {
    g.fillStyle(0x88c070, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x78b060, 1);
    g.fillRect(4, 6, 4, 2);
    g.fillRect(20, 22, 4, 2);
    g.fillStyle(0x9bd082, 1);
    g.fillRect(18, 8, 2, 2);
  });

  makeTex(scene, 'tile_paving', 32, 32, (g) => {
    g.fillStyle(0xe7dfd1, 1);
    g.fillRect(0, 0, 32, 32);
    g.lineStyle(1, 0xd4c8b4, 1);
    g.strokeRect(0, 0, 16, 16);
    g.strokeRect(16, 16, 16, 16);
    g.fillStyle(0xdfd5c5, 1);
    g.fillRect(16, 0, 16, 16);
    g.fillRect(0, 16, 16, 16);
  });

  makeTex(scene, 'tile_court', 32, 32, (g) => {
    g.fillStyle(0xd99b66, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xcf8e58, 1);
    g.fillRect(0, 0, 16, 16);
    g.fillRect(16, 16, 16, 16);
  });

  makeTex(scene, 'tile_road', 32, 32, (g) => {
    g.fillStyle(0x52525b, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x63636e, 1);
    g.fillRect(6, 8, 3, 2);
    g.fillRect(22, 20, 3, 2);
  });

  makeTex(scene, 'tile_road_line', 32, 32, (g) => {
    g.fillStyle(0x52525b, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xfef08a, 1);
    g.fillRect(4, 14, 16, 4);
  });

  makeTex(scene, 'tile_floor_koperasi', 32, 32, (g) => {
    g.fillStyle(0xfef7e6, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xd1fae5, 1);
    g.fillRect(0, 0, 16, 16);
    g.fillRect(16, 16, 16, 16);
  });

  makeTex(scene, 'tile_floor_wood', 32, 32, (g) => {
    g.fillStyle(0xd9b382, 1);
    g.fillRect(0, 0, 32, 32);
    g.lineStyle(1, 0xbd935e, 1);
    g.lineBetween(0, 8, 32, 8);
    g.lineBetween(0, 16, 32, 16);
    g.lineBetween(0, 24, 32, 24);
    g.lineBetween(16, 0, 16, 8);
    g.lineBetween(8, 8, 8, 16);
    g.lineBetween(24, 16, 24, 24);
  });

  makeTex(scene, 'tile_floor_kantin', 32, 32, (g) => {
    g.fillStyle(0xfde68a, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xfef3c7, 1);
    g.fillRect(2, 2, 12, 12);
    g.fillRect(18, 18, 12, 12);
  });

  makeTex(scene, 'tile_floor_wholesale', 32, 32, (g) => {
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(0, 0, 32, 32);
    g.lineStyle(1, 0xa8a29e, 1);
    g.strokeRect(0, 0, 32, 32);
    g.fillStyle(0xc7c3bf, 1);
    g.fillRect(6, 6, 4, 4);
  });

  // 3. Walls & Roofs
  makeTex(scene, 'tile_wall_cream', 32, 32, (g) => {
    g.fillStyle(0xfaf0dc, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xe5d3b3, 1);
    g.fillRect(0, 24, 32, 8);
    g.lineStyle(1, 0xcab490, 1);
    g.strokeRect(0, 0, 32, 32);
  });

  makeTex(scene, 'tile_wall_window', 32, 32, (g) => {
    g.fillStyle(0xfaf0dc, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xe5d3b3, 1);
    g.fillRect(0, 24, 32, 8);
    g.fillStyle(0x78350f, 1);
    g.fillRect(5, 5, 22, 16);
    g.fillStyle(0x7dd3fc, 1);
    g.fillRect(7, 7, 8, 12);
    g.fillRect(17, 7, 8, 12);
  });

  makeTex(scene, 'tile_roof_terracotta', 32, 32, (g) => {
    g.fillStyle(0xc2410c, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xea580c, 1);
    g.fillRect(0, 0, 32, 10);
    g.fillStyle(0x9a3412, 1);
    g.fillRect(0, 26, 32, 6);
    g.lineStyle(1, 0x7c2d12, 1);
    g.lineBetween(8, 0, 8, 32);
    g.lineBetween(16, 0, 16, 32);
    g.lineBetween(24, 0, 24, 32);
  });

  makeTex(scene, 'tile_roof_green', 32, 32, (g) => {
    g.fillStyle(0x0f766e, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x14b8a6, 1);
    g.fillRect(0, 0, 32, 8);
    g.fillStyle(0x115e59, 1);
    g.fillRect(0, 26, 32, 6);
    g.lineStyle(1, 0x0d4f4b, 1);
    g.lineBetween(16, 0, 16, 32);
  });

  makeTex(scene, 'tile_fence', 32, 32, (g) => {
    g.fillStyle(0x88c070, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xd6cfc7, 1);
    g.fillRect(0, 22, 32, 10);
    g.fillStyle(0x334155, 1);
    g.fillRect(2, 6, 4, 18);
    g.fillRect(10, 6, 4, 18);
    g.fillRect(18, 6, 4, 18);
    g.fillRect(26, 6, 4, 18);
    g.fillRect(0, 10, 32, 3);
    g.fillRect(0, 18, 32, 3);
  });

  // 4. Props & Furniture
  makeTex(scene, 'prop_tree', 48, 56, (g) => {
    g.fillStyle(0x1c1411, 0.22);
    g.fillEllipse(24, 50, 32, 10);
    g.fillStyle(0x78350f, 1);
    g.fillRect(19, 32, 10, 18);
    g.fillStyle(0x15803d, 1);
    g.fillCircle(24, 24, 18);
    g.fillStyle(0x16a34a, 1);
    g.fillCircle(18, 19, 12);
    g.fillCircle(30, 20, 11);
    g.fillStyle(0x4ade80, 0.5);
    g.fillCircle(20, 14, 7);
  });

  makeTex(scene, 'prop_bush', 32, 32, (g) => {
    g.fillStyle(0x166534, 1);
    g.fillCircle(16, 18, 12);
    g.fillStyle(0x22c55e, 1);
    g.fillCircle(12, 15, 8);
    g.fillCircle(21, 16, 7);
    g.fillStyle(0xfbbf24, 1);
    g.fillRect(10, 13, 3, 3);
    g.fillRect(20, 17, 3, 3);
  });

  makeTex(scene, 'prop_flagpole', 32, 96, (g) => {
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(6, 76, 20, 16);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(14, 10, 4, 72);
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(16, 8, 4);
    // Merah Putih!
    g.fillStyle(0xdc2626, 1);
    g.fillRect(18, 12, 24, 8);
    g.fillStyle(0xffffff, 1);
    g.fillRect(18, 20, 24, 8);
  });

  makeTex(scene, 'prop_bench', 48, 24, (g) => {
    g.fillStyle(0x1c1411, 0.2);
    g.fillRect(2, 18, 44, 5);
    g.fillStyle(0x92400e, 1);
    g.fillRect(4, 4, 40, 12);
    g.fillStyle(0xb45309, 1);
    g.fillRect(4, 6, 40, 4);
    g.fillStyle(0x451a03, 1);
    g.fillRect(8, 16, 4, 6);
    g.fillRect(36, 16, 4, 6);
  });

  makeTex(scene, 'prop_desk', 32, 32, (g) => {
    g.fillStyle(0x92400e, 1);
    g.fillRoundedRect(2, 6, 28, 16, 2);
    g.fillStyle(0xd97706, 1);
    g.fillRect(4, 8, 24, 10);
    g.fillStyle(0x78350f, 1);
    g.fillRect(10, 22, 12, 7);
  });

  makeTex(scene, 'prop_canteen_table', 64, 32, (g) => {
    g.fillStyle(0x78350f, 1);
    g.fillRect(4, 8, 56, 16);
    g.fillStyle(0xfef3c7, 1);
    g.fillRect(6, 10, 52, 12);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(18, 15, 3);
    g.fillStyle(0x22c55e, 1);
    g.fillCircle(44, 15, 3);
  });

  // Cashier counter (64x36)
  makeTex(scene, 'prop_kasir', 64, 36, (g) => {
    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(2, 6, 60, 26, 3);
    g.fillStyle(0xb45309, 1);
    g.fillRect(4, 8, 56, 16);
    // Cash register
    g.fillStyle(0x334155, 1);
    g.fillRect(12, 4, 18, 14);
    g.fillStyle(0x10b981, 1);
    g.fillRect(14, 6, 14, 5);
    // Ledger book
    g.fillStyle(0xfef08a, 1);
    g.fillRect(38, 10, 14, 11);
    g.lineStyle(1, 0x92400e, 1);
    g.lineBetween(45, 10, 45, 21);
  });

  // Price board (32x32)
  makeTex(scene, 'prop_papan_harga', 32, 32, (g) => {
    g.fillStyle(0x78350f, 1);
    g.fillRect(2, 2, 28, 24);
    g.fillStyle(0x14532d, 1);
    g.fillRect(4, 4, 24, 20);
    g.fillStyle(0xfef08a, 1);
    g.fillRect(7, 8, 18, 2);
    g.fillStyle(0xffffff, 1);
    g.fillRect(7, 13, 12, 2);
    g.fillRect(7, 18, 15, 2);
  });

  // Koperasi Shelves: empty, half, full (44x32)
  (['empty', 'half', 'full'] as const).forEach((state) => {
    makeTex(scene, `prop_shelf_${state}`, 44, 32, (g) => {
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(2, 2, 40, 28, 2);
      g.fillStyle(0x451a03, 1);
      g.fillRect(5, 6, 34, 8);
      g.fillRect(5, 17, 34, 8);

      const colors = [0xef4444, 0x3b82f6, 0xfbbf24, 0x10b981, 0xf97316];
      if (state === 'half' || state === 'full') {
        for (let i = 0; i < 4; i++) {
          g.fillStyle(colors[i % colors.length], 1);
          g.fillRect(7 + i * 8, 7, 6, 6);
        }
      }
      if (state === 'full') {
        for (let i = 0; i < 4; i++) {
          g.fillStyle(colors[(i + 2) % colors.length], 1);
          g.fillRect(7 + i * 8, 18, 6, 6);
        }
      }
    });
  });

  // Wholesale Props
  makeTex(scene, 'prop_boxes', 40, 36, (g) => {
    g.fillStyle(0xb45309, 1);
    g.fillRect(2, 12, 22, 20);
    g.fillStyle(0xd97706, 1);
    g.fillRect(4, 14, 18, 16);
    g.fillStyle(0x92400e, 1);
    g.fillRect(16, 4, 20, 18);
    g.fillStyle(0xf59e0b, 1);
    g.fillRect(18, 6, 16, 14);
  });

  makeTex(scene, 'prop_sacks', 36, 32, (g) => {
    g.fillStyle(0xf5f5f4, 1);
    g.fillRoundedRect(3, 8, 16, 20, 6);
    g.fillRoundedRect(17, 10, 16, 18, 6);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(6, 15, 10, 4);
    g.fillStyle(0x16a34a, 1);
    g.fillRect(20, 16, 10, 4);
  });

  // Portal Mat
  makeTex(scene, 'prop_portal', 48, 48, (g) => {
    g.fillStyle(0xf59e0b, 0.35);
    g.fillRoundedRect(2, 2, 44, 44, 8);
    g.lineStyle(2, 0xfbbf24, 1);
    g.strokeRoundedRect(4, 4, 40, 40, 6);
  });

  // Floating Quest "!" Marker
  makeTex(scene, 'icon_quest_bang', 22, 26, (g) => {
    g.fillStyle(0x1c1411, 0.3);
    g.fillCircle(11, 13, 10);
    g.fillStyle(0xf59e0b, 1);
    g.fillCircle(11, 11, 10);
    g.lineStyle(2, 0xfffbeb, 1);
    g.strokeCircle(11, 11, 10);
    g.fillStyle(0x1c1411, 1);
    g.fillRect(9, 5, 4, 8);
    g.fillRect(9, 15, 4, 3);
  });

  // Compass Arrow
  makeTex(scene, 'icon_compass', 28, 28, (g) => {
    g.fillStyle(0xf59e0b, 1);
    g.fillTriangle(14, 2, 25, 24, 14, 19);
    g.fillStyle(0xfbbf24, 1);
    g.fillTriangle(14, 2, 3, 24, 14, 19);
    g.lineStyle(2, 0x451a03, 1);
    g.strokeTriangle(14, 2, 25, 24, 3, 24);
  });

  // Heart Icon for happy customer
  makeTex(scene, 'icon_heart', 18, 18, (g) => {
    g.fillStyle(0xef4444, 1);
    g.fillCircle(6, 6, 4.5);
    g.fillCircle(12, 6, 4.5);
    g.fillTriangle(2, 7.5, 16, 7.5, 9, 16);
    g.fillStyle(0xfca5a5, 1);
    g.fillCircle(5, 5, 1.5);
  });

  // Coin Icon for cash inflow
  makeTex(scene, 'icon_coin', 18, 18, (g) => {
    g.fillStyle(0xd97706, 1);
    g.fillCircle(9, 9, 8);
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(9, 9, 6);
    g.fillStyle(0x78350f, 1);
    g.fillRect(8, 5, 2, 8);
  });

  // Cardboard Delivery Box for Koperasi shelf restock animation
  makeTex(scene, 'prop_delivery_box', 24, 22, (g) => {
    g.fillStyle(0x92400e, 1);
    g.fillRoundedRect(1, 3, 22, 18, 2);
    g.fillStyle(0xd97706, 1);
    g.fillRect(3, 5, 18, 14);
    g.fillStyle(0xfef08a, 1);
    g.fillRect(9, 5, 6, 14);
    g.lineStyle(1, 0x451a03, 1);
    g.strokeRect(2, 4, 20, 16);
  });

  // World NPC Expression Badges: Happy & Annoyed
  makeTex(scene, 'icon_expr_happy', 22, 22, (g) => {
    g.fillStyle(0xecfdf5, 1);
    g.fillCircle(11, 11, 10);
    g.lineStyle(2, 0x059669, 1);
    g.strokeCircle(11, 11, 10);
    g.fillStyle(0x065f46, 1);
    g.fillRect(6, 7, 3, 3);
    g.fillRect(13, 7, 3, 3);
    g.fillRect(7, 13, 8, 2);
    g.fillRect(6, 12, 2, 2);
    g.fillRect(14, 12, 2, 2);
  });

  makeTex(scene, 'icon_expr_annoyed', 22, 22, (g) => {
    g.fillStyle(0xfef2f2, 1);
    g.fillCircle(11, 11, 10);
    g.lineStyle(2, 0xdc2626, 1);
    g.strokeCircle(11, 11, 10);
    g.fillStyle(0x991b1b, 1);
    g.fillRect(6, 8, 3, 3);
    g.fillRect(13, 8, 3, 3);
    g.fillRect(7, 14, 8, 2);
    g.fillRect(6, 15, 2, 2);
    g.fillRect(14, 15, 2, 2);
  });

  // Floating Queue Satisfaction / Patience Bubbles (26x24)
  makeTex(scene, 'icon_queue_happy', 26, 24, (g) => {
    g.fillStyle(0x1c1411, 0.22);
    g.fillRoundedRect(2, 3, 22, 16, 6);
    g.fillStyle(0xecfdf5, 1);
    g.fillRoundedRect(1, 1, 24, 17, 6);
    g.fillTriangle(10, 17, 16, 17, 13, 23);
    g.lineStyle(2, 0x059669, 1);
    g.strokeRoundedRect(1, 1, 24, 17, 6);
    // Happy curved eyes & smile
    g.fillStyle(0x065f46, 1);
    g.fillRect(6, 6, 4, 2);
    g.fillRect(16, 6, 4, 2);
    g.fillRect(5, 7, 2, 2);
    g.fillRect(9, 7, 2, 2);
    g.fillRect(15, 7, 2, 2);
    g.fillRect(19, 7, 2, 2);
    g.fillRect(8, 12, 10, 2);
    g.fillRect(7, 11, 2, 2);
    g.fillRect(17, 11, 2, 2);
  });

  makeTex(scene, 'icon_queue_waiting', 26, 24, (g) => {
    g.fillStyle(0x1c1411, 0.22);
    g.fillRoundedRect(2, 3, 22, 16, 6);
    g.fillStyle(0xfffbeb, 1);
    g.fillRoundedRect(1, 1, 24, 17, 6);
    g.fillTriangle(10, 17, 16, 17, 13, 23);
    g.lineStyle(2, 0xd97706, 1);
    g.strokeRoundedRect(1, 1, 24, 17, 6);
    // Three waiting dots "..." + worried sweat drop
    g.fillStyle(0x92400e, 1);
    g.fillRect(6, 9, 3, 3);
    g.fillRect(11, 9, 3, 3);
    g.fillRect(16, 9, 3, 3);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(20, 4, 2, 4);
  });

  makeTex(scene, 'icon_queue_impatient', 26, 24, (g) => {
    g.fillStyle(0x1c1411, 0.25);
    g.fillRoundedRect(2, 3, 22, 16, 6);
    g.fillStyle(0xfef2f2, 1);
    g.fillRoundedRect(1, 1, 24, 17, 6);
    g.fillTriangle(10, 17, 16, 17, 13, 23);
    g.lineStyle(2, 0xdc2626, 1);
    g.strokeRoundedRect(1, 1, 24, 17, 6);
    // Furrowed angry brows + eyes
    g.fillStyle(0x991b1b, 1);
    g.fillRect(5, 5, 4, 2);
    g.fillRect(8, 6, 2, 2);
    g.fillRect(17, 5, 4, 2);
    g.fillRect(16, 6, 2, 2);
    g.fillRect(7, 8, 3, 3);
    g.fillRect(16, 8, 3, 3);
    // Frown mouth
    g.fillRect(9, 13, 8, 2);
    g.fillRect(7, 14, 2, 2);
    g.fillRect(17, 14, 2, 2);
    // Red impatience mark top-right
    g.fillStyle(0xef4444, 1);
    g.fillRect(21, 3, 2, 5);
    g.fillRect(21, 9, 2, 2);
  });
}
