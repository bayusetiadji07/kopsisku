import Phaser from 'phaser';
import {
  getMapConfig,
  NpcSpawn,
  TILE_SIZE,
  WorldMapConfig,
} from './MapData';
import {
  SERVED_COOLDOWN,
  WALKOUT_COOLDOWN,
  hasGivenUp,
  positionsAfterLeaving,
} from '../utils/queue';
import {
  facingToward,
  noticesPlayer,
  shuffledOrder,
} from '../utils/npcBehaviour';
import {
  generateAllWorldTextures,
  generatePlayerSprites,
} from './ProceduralSprites';
import {
  InteractableInfo,
  InteractableType,
  MapId,
  PlayerGender,
  ResolvedDevice,
  ShelfStock,
  TimePhase,
  UniformId,
} from '../types/game';
import { soundFX } from '../utils/sound';

export interface SceneBridgeState {
  mapId: MapId;
  playerX: number;
  playerY: number;
  uniform: UniformId;
  gender: PlayerGender;
  displayDevice: ResolvedDevice;
  playerName: string;
  timePhase: TimePhase;
  /** Seeds the per-break queue shuffle, so one day replays the same. */
  day: number;
  stock: ShelfStock;
  shelfCapacity: number;
  satisfaction: number;
  activeTargetId: InteractableType | null;
  activeTargetMap: MapId | null;
  paused: boolean;
  queueTimerEnabled: boolean;
  cashierFeedbackSeq: number;
  cashierFeedbackType: 'correct' | 'wrong' | null;
  deliveryAnimSeq: number;
  coinBurstSeq: number;
  priceBoardOpen: boolean;
  priceBoardOpenSeq: number;
}

export interface SceneCallbacks {
  onNearestChange: (info: InteractableInfo | null) => void;
  onInteract: (id: InteractableType) => void;
  onPlayerMove?: (x: number, y: number) => void;
  onDeliveryAnimPlayed?: () => void;
  /** A customer ran out of patience and left the counter unserved. */
  onCustomerWalkout?: () => void;
}

const SHOPPING_BUBBLES = [
  '2 Buku + Pulpen',
  '3 Roti + Air',
  '2 Pulpen + Roti',
  '1 Buku + Susu',
];

type QueueMood = 'happy' | 'waiting' | 'impatient';

interface ActiveNpc {
  spawn: NpcSpawn;
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  bubble: Phaser.GameObjects.Text | null;
  statusIcon: Phaser.GameObjects.Image | null;
  dir: 'down' | 'up' | 'left' | 'right';
  patrolIndex: number;
  waitTimer: number;
  queueIndex: number; // -1 if not queueing
  queueStage: 'outside' | 'door' | 'inside_door' | 'slot';
  queueWaitSeconds: number;
  queueMood: QueueMood | null;
  /** Seconds before this customer will shop again, served or fed up. */
  awayTimer: number;
}

export class SchoolScene extends Phaser.Scene {
  private bridge!: SceneBridgeState;
  private callbacks!: SceneCallbacks;

  private mapConfig!: WorldMapConfig;
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerLabel!: Phaser.GameObjects.Text;
  private playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private walkAnimTimer = 0;
  private walkFrame = 0;

  private solidGroup!: Phaser.Physics.Arcade.StaticGroup;
  private shelfSprites: Partial<Record<InteractableType, Phaser.GameObjects.Image>> = {};
  private priceBoardSprite: Phaser.GameObjects.Image | null = null;
  private npcs: ActiveNpc[] = [];

  private questBang!: Phaser.GameObjects.Image;
  private questBangBaseY = 0;
  private compassArrow!: Phaser.GameObjects.Image;
  private ambientOverlay!: Phaser.GameObjects.Rectangle;
  private motes?: Phaser.GameObjects.Particles.ParticleEmitter;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
  };

  private joystickVector = { x: 0, y: 0 };
  private tapTarget: {
    x: number;
    y: number;
    autoInteractId: InteractableType | null;
  } | null = null;
  private tapMarker!: Phaser.GameObjects.Arc;
  private tapStuckTimer = 0;
  private lastTapPos = { x: 0, y: 0 };

  private lastNearestId: InteractableType | null = null;
  private lastNearestLabel = '';
  private portalCooldown = 0;
  private posReportTimer = 0;

  private activeQueueCap = 2;
  private queueGrowTimer = 0;
  private lastCashierSeq = 0;
  private lastDeliverySeq = 0;
  private lastCoinBurstSeq = 0;
  private lastPriceBoardSeq = 0;

  constructor() {
    super({ key: 'SchoolScene' });
  }

  public init(data: { bridge: SceneBridgeState; callbacks: SceneCallbacks }) {
    this.bridge = { ...data.bridge };
    this.callbacks = data.callbacks;
    this.lastCashierSeq = data.bridge.cashierFeedbackSeq;
    this.lastDeliverySeq = data.bridge.deliveryAnimSeq;
    this.lastCoinBurstSeq = data.bridge.coinBurstSeq;
    this.lastPriceBoardSeq = data.bridge.priceBoardOpenSeq;
  }

  /**
   * Painted props, loaded under their own keys so they never collide with the
   * procedural textures of the same name. Each carries the on-screen size it
   * should take: the source art is ~420px square while the drawn tiles it
   * replaces were 44x32, so without this every prop would render enormous.
   */
  private static readonly ART_PROPS: Record<
    string,
    { file: string; w: number; h: number }
  > = {
    art_shelf_full: { file: 'shelf-full', w: 46, h: 46 },
    art_shelf_half: { file: 'shelf-half', w: 46, h: 46 },
    art_shelf_empty: { file: 'shelf-empty', w: 46, h: 46 },
    art_tree: { file: 'tree', w: 56, h: 58 },
    art_bench: { file: 'bench', w: 50, h: 36 },
    art_kasir: { file: 'kasir', w: 66, h: 52 },
  };

  /** Which procedural key each painted prop stands in for. */
  private static readonly ART_FOR: Record<string, string> = {
    prop_tree: 'art_tree',
    prop_bench: 'art_bench',
    prop_kasir: 'art_kasir',
    prop_shelf_full: 'art_shelf_full',
    prop_shelf_half: 'art_shelf_half',
    prop_shelf_empty: 'art_shelf_empty',
  };

  public preload() {
    for (const [key, spec] of Object.entries(SchoolScene.ART_PROPS)) {
      if (!this.textures.exists(key)) {
        this.load.image(key, `/assets/props/${spec.file}.webp`);
      }
    }
  }

  private applyArtProp(img: Phaser.GameObjects.Image, key: string) {
    const spec = SchoolScene.ART_PROPS[key];
    if (!spec) return;
    img.setTexture(key);
    img.setDisplaySize(spec.w, spec.h);
  }

  public create() {
    generateAllWorldTextures(this, this.bridge.uniform, this.bridge.gender);

    this.buildWorld(this.bridge.mapId, this.bridge.playerX, this.bridge.playerY);
    this.setupInput();
    this.updateAmbientLighting(this.bridge.timePhase, true);
    this.updateShelfTextures(this.bridge.stock);
    this.updateQuestIndicator();
  }

  private setupInput() {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };

      const handleActionKey = () => {
        if (this.bridge.paused) return;
        if (this.lastNearestId) {
          this.callbacks.onInteract(this.lastNearestId);
        }
      };

      this.keys.E.on('down', handleActionKey);
      this.keys.SPACE.on('down', handleActionKey);
    }

    // Tap / Click on map to walk & interact (ideal for Tablet and Papan Interaktif Digital)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.bridge.paused || !this.cameras?.main || !this.mapConfig || !this.player) {
        return;
      }
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const worldW = this.mapConfig.cols * TILE_SIZE;
      const worldH = this.mapConfig.rows * TILE_SIZE;
      const clampedX = Phaser.Math.Clamp(worldPt.x, 28, worldW - 28);
      const clampedY = Phaser.Math.Clamp(worldPt.y, 28, worldH - 28);

      // Check if user tapped directly on an interactable object/NPC
      let tappedItem: InteractableInfo | null = null;
      let minTapDist = 46;
      for (const item of this.mapConfig.interactables) {
        const d = Phaser.Math.Distance.Between(clampedX, clampedY, item.x, item.y);
        if (d < minTapDist) {
          minTapDist = d;
          tappedItem = item;
        }
      }

      // Also allow tapping directly on a student waiting in line at the Koperasi
      if (!tappedItem && this.bridge.mapId === 'school') {
        const cashierItem = this.mapConfig.interactables.find(
          (i) => i.id === 'obj_kasir'
        );
        if (cashierItem) {
          for (const npc of this.npcs) {
            if (npc.queueIndex >= 0 && npc.queueStage === 'slot') {
              const dNpc = Phaser.Math.Distance.Between(
                clampedX,
                clampedY,
                npc.sprite.x,
                npc.sprite.y - 12
              );
              if (dNpc < 30) {
                tappedItem = cashierItem;
                break;
              }
            }
          }
        }
      }

      if (tappedItem) {
        const playerDist = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          tappedItem.x,
          tappedItem.y
        );
        if (playerDist < 72) {
          this.clearTapTarget();
          this.callbacks.onInteract(tappedItem.id);
          return;
        }
        this.tapTarget = {
          x: tappedItem.x,
          y: tappedItem.y,
          autoInteractId: tappedItem.id,
        };
      } else {
        this.tapTarget = {
          x: clampedX,
          y: clampedY,
          autoInteractId: null,
        };
      }

      this.tapStuckTimer = 0;
      this.lastTapPos = { x: this.player.x, y: this.player.y };
      if (this.tapMarker) {
        this.tapMarker
          .setPosition(this.tapTarget.x, this.tapTarget.y)
          .setVisible(true)
          .setScale(1);
      }
    });
  }

  private clearTapTarget() {
    this.tapTarget = null;
    this.tapStuckTimer = 0;
    if (this.tapMarker) {
      this.tapMarker.setVisible(false);
    }
  }

  private buildWorld(mapId: MapId, spawnX: number, spawnY: number) {
    this.children.removeAll(true);
    this.npcs = [];
    this.shelfSprites = {};
    this.priceBoardSprite = null;
    this.tapTarget = null;
    this.tapStuckTimer = 0;
    this.lastNearestId = null;
    this.lastNearestLabel = '';
    this.activeQueueCap = 2;
    this.queueGrowTimer = 0;
    this.callbacks.onNearestChange(null);

    this.mapConfig = getMapConfig(mapId);
    const worldW = this.mapConfig.cols * TILE_SIZE;
    const worldH = this.mapConfig.rows * TILE_SIZE;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    // Base terrain tileSprite (1 draw call)
    this.add
      .tileSprite(0, 0, worldW, worldH, this.mapConfig.baseTile)
      .setOrigin(0, 0)
      .setDepth(0);

    this.solidGroup = this.physics.add.staticGroup();

    // Map Rects
    for (const r of this.mapConfig.rects) {
      const rx = r.col * TILE_SIZE;
      const ry = r.row * TILE_SIZE;
      const rw = r.w * TILE_SIZE;
      const rh = r.h * TILE_SIZE;
      const ts = this.add
        .tileSprite(rx, ry, rw, rh, r.tile)
        .setOrigin(0, 0)
        .setDepth(r.solid ? 2 : 1);

      if (r.solid) {
        this.physics.add.existing(ts, true);
        const body = ts.body as Phaser.Physics.Arcade.StaticBody;
        body.setSize(rw, rh);
        body.setOffset(0, 0);
        this.solidGroup.add(ts);
      }
    }

    // Building signage labels
    for (const lbl of this.mapConfig.labels) {
      this.add
        .text(lbl.col * TILE_SIZE, lbl.row * TILE_SIZE, lbl.text, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#FFFBEB',
          backgroundColor: lbl.bg ?? '#2C1E18',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(500);
    }

    // Props & Furniture
    for (const p of this.mapConfig.props) {
      const px = p.col * TILE_SIZE;
      const py = p.row * TILE_SIZE;
      const img = this.add.image(px, py, p.key).setOrigin(0.5, 0.5);
      img.setDepth(py);

      const art = SchoolScene.ART_FOR[p.key];
      if (art && this.textures.exists(art)) {
        this.applyArtProp(img, art);
      }

      if (p.interactId) {
        if (
          p.interactId === 'obj_rak_tulis' ||
          p.interactId === 'obj_rak_snack' ||
          p.interactId === 'obj_rak_atribut'
        ) {
          this.shelfSprites[p.interactId] = img;
        } else if (p.interactId === 'obj_papan_harga') {
          this.priceBoardSprite = img;
        }
      }

      if (p.solid) {
        this.physics.add.existing(img, true);
        const body = img.body as Phaser.Physics.Arcade.StaticBody;
        const bw = p.bodyW ?? img.width * 0.8;
        const bh = p.bodyH ?? img.height * 0.65;
        body.setSize(bw, bh);
        body.setOffset((img.width - bw) / 2, img.height - bh - 2);
        this.solidGroup.add(img);
      } else {
        img.setDepth(2);
      }
    }

    // Player
    const startX = Phaser.Math.Clamp(spawnX, 32, worldW - 32);
    const startY = Phaser.Math.Clamp(spawnY, 32, worldH - 32);
    this.player = this.physics.add
      .sprite(startX, startY, 'char_player_down_0')
      .setOrigin(0.5, 0.75);
    this.player.setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setSize(18, 12);
    pBody.setOffset(7, 24);

    this.playerLabel = this.add
      .text(startX, startY - 34, this.bridge.playerName || 'Kamu', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#FFFFFF',
        backgroundColor: 'rgba(28, 20, 17, 0.72)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(600);

    this.physics.add.collider(this.player, this.solidGroup);

    // NPCs
    let queueCounter = 0;
    for (const n of this.mapConfig.npcs) {
      const nx = n.col * TILE_SIZE;
      const ny = n.row * TILE_SIZE;
      const sprite = this.add
        .sprite(nx, ny, `char_${n.spriteKey}_down_0`)
        .setOrigin(0.5, 0.75);
      sprite.setDepth(ny);

      const label = this.add
        .text(nx, ny - 34, n.name, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#FEF3C7',
          backgroundColor: 'rgba(44, 30, 24, 0.75)',
          padding: { x: 5, y: 1.5 },
        })
        .setOrigin(0.5, 1)
        .setDepth(590);

      let bubble: Phaser.GameObjects.Text | null = null;
      let statusIcon: Phaser.GameObjects.Image | null = null;
      const qIdx = n.joinsBreakQueue ? queueCounter++ : -1;
      if (qIdx >= 0) {
        bubble = this.add
          .text(
            nx,
            ny - 52,
            SHOPPING_BUBBLES[qIdx % SHOPPING_BUBBLES.length],
            {
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: '10px',
              fontStyle: 'bold',
              color: '#2C1E18',
              backgroundColor: '#FFFBF2',
              padding: { x: 5, y: 2 },
            }
          )
          .setOrigin(0.5, 1)
          .setDepth(620)
          .setVisible(false);

        statusIcon = this.add
          .image(nx - 20, ny - 32, 'icon_queue_happy')
          .setOrigin(0.5, 0.5)
          .setDepth(635)
          .setVisible(false);
      }

      this.npcs.push({
        spawn: n,
        sprite,
        label,
        bubble,
        statusIcon,
        dir: 'down',
        patrolIndex: 0,
        waitTimer: 0.4 + Math.random() * 1.4,
        queueIndex: qIdx,
        queueStage: 'outside',
        queueWaitSeconds: 0,
        queueMood: null,
        awayTimer: 0,
      });
    }

    // Tap-to-walk destination ring
    this.tapMarker = this.add
      .circle(0, 0, 12, 0xf59e0b, 0.25)
      .setStrokeStyle(2, 0xfbbf24, 0.95)
      .setDepth(5)
      .setVisible(false);

    // Quest Marker "!"
    this.questBang = this.add
      .image(0, 0, 'icon_quest_bang')
      .setDepth(850)
      .setVisible(false);

    // Compass Arrow
    this.compassArrow = this.add
      .image(0, 0, 'icon_compass')
      .setDepth(840)
      .setAlpha(0.9)
      .setVisible(false);

    // Ambient sky/time overlay
    this.ambientOverlay = this.add
      .rectangle(0, 0, this.scale.width * 2, this.scale.height * 2, 0xffffff, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(900);

    this.createAtmosphere();

    // Camera follow
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setRoundPixels(true);
    this.applyResponsiveZoom(this.scale.width, this.scale.height);
    this.portalCooldown = 1.0;

    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      if (this.ambientOverlay) {
        this.ambientOverlay.setSize(gameSize.width + 40, gameSize.height + 40);
      }
      this.fitAtmosphere(gameSize.width, gameSize.height);
      this.applyResponsiveZoom(gameSize.width, gameSize.height);
    });
  }

  private getBaseZoom(width: number, height: number): number {
    const device = this.bridge.displayDevice;
    if (device === 'ifp') {
      return width >= 1650 ? 2.05 : 1.85;
    }
    if (device === 'desktop') {
      return 1.65;
    }
    if (device === 'tablet') {
      return width >= 900 ? 1.5 : 1.38;
    }
    return width > height ? 1.28 : 1.2;
  }

  private applyResponsiveZoom(width: number, height: number) {
    if (!this.cameras?.main) return;
    const base = this.getBaseZoom(width, height);
    this.cameras.main.setZoom(this.bridge.priceBoardOpen ? base * 1.12 : base);
  }

  public syncBridgeState(next: SceneBridgeState) {
    const mapChanged = next.mapId !== this.bridge.mapId;
    const uniformChanged = next.uniform !== this.bridge.uniform;
    const genderChanged = next.gender !== this.bridge.gender;
    const deviceChanged = next.displayDevice !== this.bridge.displayDevice;
    const priceBoardClosed = this.bridge.priceBoardOpen && !next.priceBoardOpen;
    const stockChanged =
      next.stock.alatTulis !== this.bridge.stock.alatTulis ||
      next.stock.snack !== this.bridge.stock.snack ||
      next.stock.atribut !== this.bridge.stock.atribut;
    const phaseChanged = next.timePhase !== this.bridge.timePhase;

    this.bridge = { ...next };

    if (next.paused) {
      this.clearTapTarget();
    }

    if (uniformChanged || genderChanged) {
      generatePlayerSprites(this, next.uniform, next.gender);
    }

    if (deviceChanged) {
      this.applyResponsiveZoom(this.scale.width, this.scale.height);
    }

    if (mapChanged) {
      this.cameras.main.fadeOut(180, 28, 20, 17);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.buildWorld(next.mapId, next.playerX, next.playerY);
        this.updateShelfTextures(next.stock);
        this.updateAmbientLighting(next.timePhase, true);
        this.updateQuestIndicator();
        this.cameras.main.fadeIn(220, 28, 20, 17);
        if (next.mapId === 'school' && next.deliveryAnimSeq !== this.lastDeliverySeq) {
          this.lastDeliverySeq = next.deliveryAnimSeq;
          this.playDeliveryBoxAnimation();
        }
      });
      return;
    }

    if (this.playerLabel) {
      this.playerLabel.setText(next.playerName || 'Kamu');
    }
    if (stockChanged) {
      this.updateShelfTextures(next.stock);
    }
    if (phaseChanged) {
      this.updateAmbientLighting(next.timePhase, false);
      if (next.timePhase === 'ISTIRAHAT') {
        this.reshuffleQueueOrder(next.day);
      }
    }
    if (next.cashierFeedbackSeq !== this.lastCashierSeq && next.cashierFeedbackType) {
      this.lastCashierSeq = next.cashierFeedbackSeq;
      this.playCashierFeedback(next.cashierFeedbackType);
    }
    if (next.coinBurstSeq !== this.lastCoinBurstSeq) {
      this.lastCoinBurstSeq = next.coinBurstSeq;
      this.playCoinBurst();
    }
    if (next.priceBoardOpenSeq !== this.lastPriceBoardSeq) {
      this.lastPriceBoardSeq = next.priceBoardOpenSeq;
      this.playPriceBoardFocus();
    } else if (priceBoardClosed) {
      this.playPriceBoardUnfocus();
    }
    if (next.mapId === 'school' && next.deliveryAnimSeq !== this.lastDeliverySeq) {
      this.lastDeliverySeq = next.deliveryAnimSeq;
      this.playDeliveryBoxAnimation();
    }
    this.updateQuestIndicator();
  }

  private playPriceBoardFocus() {
    if (this.bridge.mapId !== 'school' || !this.cameras?.main) return;

    const baseZoom = this.getBaseZoom(this.scale.width, this.scale.height);
    this.tweens.killTweensOf(this.cameras.main);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: baseZoom * 1.12,
      duration: 240,
      ease: 'Cubic.easeOut',
    });

    const board = this.priceBoardSprite;
    const bx = board ? board.x : 18.5 * TILE_SIZE;
    const by = board ? board.y : 4.1 * TILE_SIZE;

    if (board) {
      this.tweens.killTweensOf(board);
      board.setScale(1);
      this.tweens.add({
        targets: board,
        scaleX: 1.18,
        scaleY: 1.18,
        duration: 140,
        yoyo: true,
        ease: 'Back.easeOut',
      });
    }

    // Expanding chalk & wood highlight ring
    const ring = this.add
      .circle(bx, by, 12, 0xfef3c7, 0.35)
      .setStrokeStyle(2.5, 0xf59e0b, 1)
      .setDepth(870);
    this.tweens.add({
      targets: ring,
      scale: 2.3,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    // Chalk dust sparkles around the price board
    for (let i = 0; i < 6; i++) {
      const spark = this.add
        .rectangle(bx, by - 4, 4, 4, i % 2 === 0 ? 0xfef3c7 : 0xfbbf24)
        .setDepth(875);
      const angle = (Math.PI * 2 * i) / 6;
      this.tweens.add({
        targets: spark,
        x: bx + Math.cos(angle) * 26,
        y: by - 4 + Math.sin(angle) * 20,
        alpha: 0,
        duration: 340,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private playPriceBoardUnfocus() {
    if (!this.cameras?.main) return;
    const baseZoom = this.getBaseZoom(this.scale.width, this.scale.height);
    this.tweens.killTweensOf(this.cameras.main);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: baseZoom,
      duration: 220,
      ease: 'Cubic.easeOut',
    });
    if (this.priceBoardSprite) {
      this.priceBoardSprite.setScale(1);
    }
  }

  private playCoinBurst() {
    if (!this.player) return;
    soundFX.playCoin();
    const originX = this.player.x;
    const originY = this.player.y - 24;
    const count = 10;

    for (let i = 0; i < count; i++) {
      const coin = this.add
        .image(originX, originY, 'icon_coin')
        .setDepth(880)
        .setScale(0.85);
      const angle = (-Math.PI / 2) + ((i - (count - 1) / 2) * 0.28);
      const dist = 34 + Math.random() * 28;
      const targetX = originX + Math.cos(angle) * dist;
      const targetY = originY + Math.sin(angle) * dist - 14;

      this.tweens.add({
        targets: coin,
        x: targetX,
        y: targetY,
        duration: 380 + Math.random() * 140,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: coin,
            y: targetY + 26,
            alpha: 0,
            duration: 360,
            ease: 'Quad.easeIn',
            onComplete: () => coin.destroy(),
          });
        },
      });
    }
  }

  private playCashierFeedback(type: 'correct' | 'wrong') {
    if (this.bridge.mapId !== 'school') return;
    const queuedFront = this.npcs.find((n) => n.queueIndex === 0);
    const fxX = queuedFront ? queuedFront.sprite.x : 15.5 * TILE_SIZE;
    const fxY = queuedFront ? queuedFront.sprite.y - 36 : 6.2 * TILE_SIZE;

    if (type === 'correct') {
      // Spawn floating heart, happy expression badge, and coin icons
      const happyBadge = this.add.image(fxX + 12, fxY - 4, 'icon_expr_happy').setDepth(862);
      const heart = this.add.image(fxX - 10, fxY, 'icon_heart').setDepth(860);
      const coin = this.add.image(15.5 * TILE_SIZE, 4.9 * TILE_SIZE, 'icon_coin').setDepth(860);
      const plusTxt = this.add
        .text(15.5 * TILE_SIZE + 14, 4.9 * TILE_SIZE, '+Kas!', {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#065F46',
          backgroundColor: '#D1FAE5',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0, 0.5)
        .setDepth(860);

      this.tweens.add({
        targets: [heart, coin, plusTxt, happyBadge],
        y: '-=36',
        alpha: 0,
        duration: 1200,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          heart.destroy();
          coin.destroy();
          plusTxt.destroy();
          happyBadge.destroy();
        },
      });

      if (queuedFront) {
        queuedFront.queueWaitSeconds = 0;
        queuedFront.queueMood = 'happy';
        // The line steps forward and the served customer goes to the back.
        // This used to shrink activeQueueCap instead, which dropped whoever
        // held the highest index -- serving Riko sent Maya home.
        this.shiftQueueAfterLeaving(queuedFront);
        queuedFront.awayTimer = SERVED_COOLDOWN;
      }
      for (const npc of this.npcs) {
        if (npc !== queuedFront && npc.queueIndex >= 0 && npc.queueStage === 'slot') {
          npc.queueWaitSeconds = Math.max(0, npc.queueWaitSeconds - 8);
        }
      }
    } else {
      // Annoyed expression badge + Protest bubble
      const annoyedBadge = this.add.image(fxX, fxY - 34, 'icon_expr_annoyed').setDepth(866);
      const protest = this.add
        .text(fxX, fxY - 10, 'Salah hitung!', {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#FFFFFF',
          backgroundColor: '#DC2626',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(865);

      this.tweens.add({
        targets: [protest, annoyedBadge],
        y: '-=22',
        alpha: 0,
        duration: 1400,
        onComplete: () => {
          protest.destroy();
          annoyedBadge.destroy();
        },
      });

      for (const npc of this.npcs) {
        if (npc.queueIndex >= 0 && npc.queueStage === 'slot') {
          npc.queueWaitSeconds = Math.max(npc.queueWaitSeconds, 22);
        }
      }

      if (queuedFront) {
        this.tweens.add({
          targets: queuedFront.sprite,
          x: queuedFront.sprite.x + 4,
          duration: 60,
          yoyo: true,
          repeat: 3,
        });
      }
    }
  }

  private playDeliveryBoxAnimation() {
    if (this.bridge.mapId !== 'school') return;
    const targets = [
      { x: 20.5 * TILE_SIZE, y: 4.8 * TILE_SIZE },
      { x: 22 * TILE_SIZE, y: 6.5 * TILE_SIZE },
      { x: 20.5 * TILE_SIZE, y: 7.8 * TILE_SIZE },
    ];
    const startX = 18.5 * TILE_SIZE;
    const startY = 9.8 * TILE_SIZE;

    targets.forEach((t, idx) => {
      const box = this.add
        .image(startX + (idx - 1) * 14, startY, 'prop_delivery_box')
        .setDepth(800);

      this.tweens.add({
        targets: box,
        x: t.x,
        y: t.y,
        delay: idx * 220,
        duration: 850,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          const badge = this.add
            .text(t.x, t.y - 18, '+Stok Masuk!', {
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: '10px',
              fontStyle: 'bold',
              color: '#065F46',
              backgroundColor: '#ECFDF5',
              padding: { x: 4, y: 2 },
            })
            .setOrigin(0.5, 1)
            .setDepth(820);
          box.destroy();
          this.tweens.add({
            targets: badge,
            y: '-=18',
            alpha: 0,
            duration: 950,
            onComplete: () => badge.destroy(),
          });
        },
      });
    });

    this.callbacks.onDeliveryAnimPlayed?.();
  }

  public setJoystickVector(vx: number, vy: number) {
    this.joystickVector.x = vx;
    this.joystickVector.y = vy;
  }

  public triggerNearestInteract() {
    if (this.bridge.paused) return;
    if (this.lastNearestId) {
      this.callbacks.onInteract(this.lastNearestId);
    }
  }

  private updateShelfTextures(stock: ShelfStock) {
    // Thresholds are a SHARE of capacity, not raw units. The rak upgrade
    // raises a shelf from 100 to as much as 200, so a fixed `>= 65` would
    // have drawn a third-full shelf as a full one.
    const capacity = Math.max(1, this.bridge.shelfCapacity ?? 100);
    const pick = (val: number) => {
      const share = val / capacity;
      if (share >= 0.6) return 'shelf_full';
      if (share >= 0.22) return 'shelf_half';
      return 'shelf_empty';
    };
    const set = (
      img: Phaser.GameObjects.Image | undefined,
      state: string
    ) => {
      if (!img) return;
      const art = `art_${state}`;
      if (this.textures.exists(art)) {
        this.applyArtProp(img, art);
      } else {
        img.setTexture(`prop_${state}`);
      }
    };
    set(this.shelfSprites.obj_rak_tulis, pick(stock.alatTulis));
    set(this.shelfSprites.obj_rak_snack, pick(stock.snack));
    set(this.shelfSprites.obj_rak_atribut, pick(stock.atribut));
  }

  /**
   * Slow motes so the air is not perfectly still, thicker when the sun is
   * low. The vignette is a CSS layer over the canvas instead of a Phaser
   * object: anything with setScrollFactor(0) is still scaled by the camera
   * zoom, which pushed its dark edge off-screen entirely.
   */
  private createAtmosphere() {
    const MOTE = 'fx_mote';
    if (!this.textures.exists(MOTE)) {
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(3, 3, 3);
      g.generateTexture(MOTE, 6, 6);
      g.destroy();
    }

    this.motes = this.add.particles(0, 0, MOTE, {
      x: { min: 0, max: 900 },
      y: { min: 0, max: 600 },
      lifespan: 9000,
      speedX: { min: -7, max: 7 },
      speedY: { min: -10, max: -3 },
      scale: { min: 0.22, max: 0.6 },
      alpha: { start: 0.9, end: 0 },
      frequency: 280,
      quantity: 1,
      blendMode: 'ADD',
    });
    this.motes.setScrollFactor(0).setDepth(899);

    this.fitAtmosphere(this.scale.width, this.scale.height);
  }

  private fitAtmosphere(_width: number, _height: number) {
    // Motes spawn across a fixed area wider than any viewport we support;
    // the ones that land off-screen simply are not drawn, which keeps the
    // resize path free of emitter surgery.
    this.motes?.setPosition(0, 0);
  }

  private updateAtmosphere(phase: TimePhase) {
    // Low sun means a heavier frame and more visible dust in the light.
    const moteAlpha = phase === 'SIANG' ? 0.14 : 0.3;
    // Emitter-level alpha, so the per-particle fade in the config is kept.
    this.motes?.setAlpha(moteAlpha);
  }

  private updateAmbientLighting(phase: TimePhase, immediate: boolean) {
    this.updateAtmosphere(phase);
    if (!this.ambientOverlay) return;
    let color = 0xffffff;
    let alpha = 0;
    if (phase === 'PAGI') {
      color = 0x93c5fd;
      alpha = 0.06;
    } else if (phase === 'ISTIRAHAT') {
      color = 0xfef08a;
      alpha = 0.04;
    } else if (phase === 'SIANG') {
      color = 0xffffff;
      alpha = 0;
    } else if (phase === 'PULANG') {
      color = 0xf97316;
      alpha = 0.16;
    }
    this.ambientOverlay.setFillStyle(color, immediate ? alpha : this.ambientOverlay.fillAlpha);
    if (!immediate) {
      this.tweens.add({
        targets: this.ambientOverlay,
        fillAlpha: alpha,
        duration: 800,
      });
    }
  }

  private resolveTargetCoord(): { x: number; y: number } | null {
    const { activeTargetId, activeTargetMap, mapId } = this.bridge;
    if (!activeTargetId) return null;

    if (activeTargetMap && activeTargetMap !== mapId) {
      const portalId: InteractableType =
        mapId === 'school' ? 'portal_to_wholesale' : 'portal_to_school';
      const portal = this.mapConfig.interactables.find((i) => i.id === portalId);
      return portal ? { x: portal.x, y: portal.y } : null;
    }

    const found = this.mapConfig.interactables.find((i) => i.id === activeTargetId);
    return found ? { x: found.x, y: found.y } : null;
  }

  private updateQuestIndicator() {
    if (!this.questBang) return;
    const coord = this.resolveTargetCoord();
    if (!coord) {
      this.questBang.setVisible(false);
      this.compassArrow.setVisible(false);
      return;
    }
    this.questBangBaseY = coord.y - 44;
    this.questBang.setPosition(coord.x, this.questBangBaseY).setVisible(true);
  }

  public update(time: number, delta: number) {
    if (!this.player || !this.mapConfig) return;
    const dt = Math.min(delta / 1000, 0.05);

    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    }

    // Queue growth if player is slow during break time & timer is enabled
    if (
      this.bridge.mapId === 'school' &&
      this.bridge.timePhase === 'ISTIRAHAT' &&
      this.bridge.queueTimerEnabled &&
      !this.bridge.paused
    ) {
      this.queueGrowTimer += dt;
      if (this.queueGrowTimer >= 16) {
        this.queueGrowTimer = 0;
        if (this.activeQueueCap < 4) {
          this.activeQueueCap += 1;
        }
      }
    }

    this.handlePlayerMovement(dt);
    this.updateNpcs(dt, time);
    this.updateNearestInteractable();
    this.updateQuestVisuals(time);

    this.posReportTimer += dt;
    if (this.posReportTimer >= 1.0 && this.callbacks.onPlayerMove) {
      this.posReportTimer = 0;
      this.callbacks.onPlayerMove(Math.round(this.player.x), Math.round(this.player.y));
    }
  }

  private handlePlayerMovement(dt: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (this.bridge.paused) {
      body.setVelocity(0, 0);
      this.player.setTexture(`char_player_${this.playerDir}_0`);
      return;
    }

    let vx = this.joystickVector.x;
    let vy = this.joystickVector.y;

    if (this.cursors && this.keys) {
      if (this.cursors.left.isDown || this.keys.A.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.keys.D.isDown) vx += 1;
      if (this.cursors.up.isDown || this.keys.W.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.keys.S.isDown) vy += 1;
    }

    const manualLen = Math.hypot(vx, vy);
    if (manualLen > 0.12) {
      this.clearTapTarget();
    } else if (this.tapTarget) {
      const dx = this.tapTarget.x - this.player.x;
      const dy = this.tapTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      const isPortal =
        this.tapTarget.autoInteractId === 'portal_to_wholesale' ||
        this.tapTarget.autoInteractId === 'portal_to_school';
      const stopThreshold =
        this.tapTarget.autoInteractId && !isPortal ? 54 : 14;

      if (dist <= stopThreshold) {
        const autoId = this.tapTarget.autoInteractId;
        this.clearTapTarget();
        body.setVelocity(0, 0);
        this.walkFrame = 0;
        this.player.setTexture(`char_player_${this.playerDir}_0`);
        if (autoId) {
          this.callbacks.onInteract(autoId);
        }
        return;
      }

      vx = dx / dist;
      vy = dy / dist;

      // Cancel tap-to-walk smoothly if blocked by wall/furniture
      const movedSinceCheck = Math.hypot(
        this.player.x - this.lastTapPos.x,
        this.player.y - this.lastTapPos.y
      );
      if (movedSinceCheck < 1.5) {
        this.tapStuckTimer += dt;
        if (this.tapStuckTimer >= 0.4) {
          this.clearTapTarget();
          vx = 0;
          vy = 0;
        }
      } else {
        this.tapStuckTimer = 0;
        this.lastTapPos = { x: this.player.x, y: this.player.y };
      }

      if (this.tapMarker && this.tapMarker.visible) {
        const pulse = 0.92 + Math.sin(this.time.now / 150) * 0.12;
        this.tapMarker.setScale(pulse);
      }
    }

    const len = Math.hypot(vx, vy);
    const speed = 155;
    if (len > 0.12) {
      const nx = vx / Math.max(1, len);
      const ny = vy / Math.max(1, len);
      body.setVelocity(nx * speed, ny * speed);

      if (Math.abs(nx) > Math.abs(ny)) {
        this.playerDir = nx < 0 ? 'left' : 'right';
      } else {
        this.playerDir = ny < 0 ? 'up' : 'down';
      }

      this.walkAnimTimer += dt;
      if (this.walkAnimTimer >= 0.16) {
        this.walkAnimTimer = 0;
        this.walkFrame = this.walkFrame === 0 ? 1 : 0;
        if (this.walkFrame === 1) {
          soundFX.playFootstep();
        }
      }
      this.player.setTexture(`char_player_${this.playerDir}_${this.walkFrame}`);
    } else {
      body.setVelocity(0, 0);
      this.walkFrame = 0;
      this.player.setTexture(`char_player_${this.playerDir}_0`);
    }

    this.player.setDepth(this.player.y);
    this.playerLabel.setPosition(this.player.x, this.player.y - 34);
  }

  /** Close the gap a departing customer leaves and send them to the back. */
  private shiftQueueAfterLeaving(leaving: ActiveNpc) {
    const next = positionsAfterLeaving(
      this.npcs.map((n) => n.queueIndex),
      leaving.queueIndex
    );
    this.npcs.forEach((n, i) => {
      n.queueIndex = next[i];
    });
  }

  /** Clear a customer off the counter and keep them away for a while. */
  private sendCustomerHome(npc: ActiveNpc, cooldown: number) {
    npc.awayTimer = cooldown;
    npc.queueWaitSeconds = 0;
    npc.queueMood = null;
    npc.queueStage = 'outside';
    npc.bubble?.setVisible(false);
    npc.statusIcon?.setVisible(false);
  }

  /**
   * Hand out fresh queue positions at the start of a break. Positions were
   * assigned once in map order and never changed, so Riko was first in line
   * in every break of every playthrough. Seeded by the day so one break is
   * still reproducible.
   */
  private reshuffleQueueOrder(day: number) {
    const queuers = this.npcs.filter((n) => n.queueIndex >= 0);
    const order = shuffledOrder(queuers.length, day * 31 + 7);
    queuers.forEach((n, i) => {
      n.queueIndex = order[i];
      n.queueWaitSeconds = 0;
      n.queueStage = 'outside';
    });
  }

  /**
   * Turn an idle NPC toward the player when they come close. Returns whether
   * they noticed, so a patroller can linger a moment instead of walking off
   * mid-greeting.
   */
  private facePlayerIfNear(npc: ActiveNpc): boolean {
    const dist = Phaser.Math.Distance.Between(
      npc.sprite.x,
      npc.sprite.y,
      this.player.x,
      this.player.y
    );
    if (!noticesPlayer(dist)) return false;
    npc.dir = facingToward(
      npc.sprite.x,
      npc.sprite.y,
      this.player.x,
      this.player.y
    );
    return true;
  }

  private resolveQueueMood(npc: ActiveNpc): QueueMood {
    const sat = this.bridge.satisfaction ?? 4.0;
    if (sat < 2.8 || npc.queueWaitSeconds >= 20) {
      return 'impatient';
    }
    if (sat < 3.8 || npc.queueWaitSeconds >= 10) {
      return 'waiting';
    }
    return 'happy';
  }

  private getQueueMoodTexture(mood: QueueMood): string {
    if (mood === 'impatient') return 'icon_queue_impatient';
    if (mood === 'waiting') return 'icon_queue_waiting';
    return 'icon_queue_happy';
  }

  private updateNpcs(dt: number, time: number) {
    const isBreak = this.bridge.timePhase === 'ISTIRAHAT';
    const doorOut = { x: 18.5 * TILE_SIZE, y: 10.6 * TILE_SIZE };
    const doorIn = { x: 18.5 * TILE_SIZE, y: 8.2 * TILE_SIZE };

    for (const npc of this.npcs) {
      if (npc.awayTimer > 0) {
        npc.awayTimer = Math.max(0, npc.awayTimer - dt);
      }

      const wantsQueue =
        isBreak &&
        npc.queueIndex >= 0 &&
        npc.queueIndex < this.activeQueueCap &&
        npc.awayTimer <= 0 &&
        Boolean(this.mapConfig.queueSlots[npc.queueIndex]);

      if (wantsQueue) {
        const slot = this.mapConfig.queueSlots[npc.queueIndex];
        let target = slot;
        if (npc.queueStage === 'outside') target = doorOut;
        else if (npc.queueStage === 'door') target = doorIn;

        const arrived = this.moveNpcToward(npc, target.x, target.y, 78, dt, time);
        if (arrived) {
          if (npc.queueStage === 'outside') npc.queueStage = 'door';
          else if (npc.queueStage === 'door') npc.queueStage = 'inside_door';
          else if (npc.queueStage === 'inside_door') npc.queueStage = 'slot';
          else {
            npc.dir = 'up';
            npc.sprite.setTexture(`char_${npc.spawn.spriteKey}_up_0`);
            if (!this.bridge.paused && this.bridge.queueTimerEnabled) {
              npc.queueWaitSeconds = Math.min(40, npc.queueWaitSeconds + dt);
            }

            // Out of patience: the customer leaves unserved. Until this
            // existed, an impatient mood was only an icon shaking faster --
            // nothing read it, so ignoring the queue cost the player nothing.
            if (hasGivenUp(npc.queueWaitSeconds)) {
              this.shiftQueueAfterLeaving(npc);
              this.sendCustomerHome(npc, WALKOUT_COOLDOWN);
              this.callbacks.onCustomerWalkout?.();
              continue;
            }

            const mood = this.resolveQueueMood(npc);
            npc.queueMood = mood;

            if (npc.bubble) {
              npc.bubble
                .setPosition(npc.sprite.x, npc.sprite.y - 50)
                .setVisible(true);
            }
            if (npc.statusIcon) {
              const sideOffset = npc.queueIndex === 3 ? 20 : -20;
              const bob =
                mood === 'impatient'
                  ? Math.sin(time / 110 + npc.queueIndex) * 2.4
                  : Math.sin(time / 280 + npc.queueIndex) * 1.8;
              const shakeX =
                mood === 'impatient'
                  ? Math.sin(time / 70 + npc.queueIndex) * 1.1
                  : 0;
              npc.statusIcon
                .setTexture(this.getQueueMoodTexture(mood))
                .setPosition(
                  npc.sprite.x + sideOffset + shakeX,
                  npc.sprite.y - 32 + bob
                )
                .setVisible(true);
            }
          }
        } else {
          if (npc.bubble) npc.bubble.setVisible(false);
          if (npc.statusIcon) npc.statusIcon.setVisible(false);
        }
        continue;
      } else {
        if (npc.bubble) npc.bubble.setVisible(false);
        if (npc.statusIcon) {
          if (npc.awayTimer > 0) {
            npc.statusIcon
              .setTexture('icon_queue_happy')
              .setPosition(
                npc.sprite.x + 18,
                npc.sprite.y - 32 + Math.sin(time / 200) * 2
              )
              .setVisible(true);
          } else {
            npc.statusIcon.setVisible(false);
          }
        }
        if (npc.queueStage !== 'outside') {
          let target = doorOut;
          if (npc.queueStage === 'slot' || npc.queueStage === 'inside_door') {
            target = doorIn;
          }
          const arrived = this.moveNpcToward(npc, target.x, target.y, 75, dt, time);
          if (arrived) {
            if (npc.queueStage === 'slot' || npc.queueStage === 'inside_door') {
              npc.queueStage = 'door';
            } else {
              npc.queueStage = 'outside';
              npc.queueWaitSeconds = 0;
              npc.queueMood = null;
            }
          }
          continue;
        } else {
          npc.queueWaitSeconds = 0;
          npc.queueMood = null;
        }
      }

      // Standing still is the moment to look up. An NPC who never
      // acknowledges the player reads as scenery, however good the art.
      const noticed = this.facePlayerIfNear(npc);

      // Regular patrol NPCs
      const patrol = npc.spawn.patrol;
      if (!patrol || patrol.length === 0) {
        npc.sprite.setTexture(`char_${npc.spawn.spriteKey}_${npc.dir}_0`);
        npc.sprite.setDepth(npc.sprite.y);
        continue;
      }

      if (npc.waitTimer > 0) {
        // Noticing the player buys them a beat before they walk on.
        npc.waitTimer -= noticed ? dt * 0.35 : dt;
        npc.sprite.setTexture(`char_${npc.spawn.spriteKey}_${npc.dir}_0`);
        continue;
      }

      const wp = patrol[npc.patrolIndex];
      const arrived = this.moveNpcToward(
        npc,
        wp.col * TILE_SIZE,
        wp.row * TILE_SIZE,
        58,
        dt,
        time
      );
      if (arrived) {
        npc.patrolIndex = (npc.patrolIndex + 1) % patrol.length;
        npc.waitTimer = 1.0 + Math.random() * 1.5;
      }
    }
  }

  private moveNpcToward(
    npc: ActiveNpc,
    tx: number,
    ty: number,
    speed: number,
    dt: number,
    time: number
  ): boolean {
    const dx = tx - npc.sprite.x;
    const dy = ty - npc.sprite.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 4) {
      npc.sprite.setPosition(tx, ty);
      npc.sprite.setDepth(ty);
      npc.label.setPosition(tx, ty - 34);
      return true;
    }

    const step = Math.min(dist, speed * dt);
    npc.sprite.x += (dx / dist) * step;
    npc.sprite.y += (dy / dist) * step;
    npc.sprite.setDepth(npc.sprite.y);
    npc.label.setPosition(npc.sprite.x, npc.sprite.y - 34);

    if (Math.abs(dx) > Math.abs(dy)) {
      npc.dir = dx < 0 ? 'left' : 'right';
    } else {
      npc.dir = dy < 0 ? 'up' : 'down';
    }
    const frame = Math.floor(time / 200) % 2;
    npc.sprite.setTexture(`char_${npc.spawn.spriteKey}_${npc.dir}_${frame}`);
    return false;
  }

  private updateNearestInteractable() {
    if (this.bridge.paused) return;

    let best: InteractableInfo | null = null;
    let bestDist = 72;

    for (const item of this.mapConfig.interactables) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        item.x,
        item.y
      );

      if (
        (item.id === 'portal_to_wholesale' || item.id === 'portal_to_school') &&
        dist < 26 &&
        this.portalCooldown <= 0
      ) {
        this.portalCooldown = 1.5;
        this.callbacks.onInteract(item.id);
        return;
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    }

    // Also allow interacting with cashier when standing next to waiting Koperasi NPCs
    if (!best && this.bridge.mapId === 'school') {
      const cashierItem = this.mapConfig.interactables.find(
        (i) => i.id === 'obj_kasir'
      );
      if (cashierItem) {
        for (const npc of this.npcs) {
          if (
            npc.queueIndex >= 0 &&
            npc.queueStage === 'slot' &&
            npc.awayTimer <= 0
          ) {
            const dNpc = Phaser.Math.Distance.Between(
              this.player.x,
              this.player.y,
              npc.sprite.x,
              npc.sprite.y
            );
            if (dNpc < 58 && dNpc < bestDist) {
              bestDist = dNpc;
              best = cashierItem;
            }
          }
        }
      }
    }

    let resolvedBest = best;
    if (best && best.id === 'obj_kasir' && this.bridge.mapId === 'school') {
      const waitingFront = this.npcs
        .filter(
          (n) =>
            n.queueIndex >= 0 &&
            n.queueStage === 'slot' &&
            n.awayTimer <= 0
        )
        .sort((a, b) => a.queueIndex - b.queueIndex)[0];
      if (waitingFront) {
        const mood = waitingFront.queueMood ?? this.resolveQueueMood(waitingFront);
        const moodLabel =
          mood === 'impatient'
            ? 'Tidak Sabar!'
            : mood === 'waiting'
              ? 'Menunggu'
              : 'Puas';
        resolvedBest = {
          ...best,
          actionLabel: `Layani ${waitingFront.spawn.name} (${moodLabel})`,
        };
      }
    }

    const nextId = resolvedBest ? resolvedBest.id : null;
    const nextLabel = resolvedBest ? resolvedBest.actionLabel : '';
    if (nextId !== this.lastNearestId || nextLabel !== this.lastNearestLabel) {
      this.lastNearestId = nextId;
      this.lastNearestLabel = nextLabel;
      this.callbacks.onNearestChange(resolvedBest);
    }
  }

  private updateQuestVisuals(time: number) {
    if (this.questBang && this.questBang.visible) {
      this.questBang.y = this.questBangBaseY + Math.sin(time / 220) * 4;
    }

    const coord = this.resolveTargetCoord();
    if (!coord || !this.compassArrow) {
      this.compassArrow?.setVisible(false);
      return;
    }

    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      coord.x,
      coord.y
    );

    if (dist > 130) {
      const angle = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        coord.x,
        coord.y
      );
      this.compassArrow
        .setVisible(true)
        .setPosition(
          this.player.x + Math.cos(angle) * 44,
          this.player.y - 10 + Math.sin(angle) * 44
        )
        .setRotation(angle + Math.PI / 2);
    } else {
      this.compassArrow.setVisible(false);
    }
  }
}
