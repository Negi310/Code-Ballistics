import { Ticker } from 'pixi.js';
import { EventBus } from './EventBus';
import { GameState } from './GameState';
import { EntityManager } from './EntityManager';
import { InputSystem } from '../systems/InputSystem';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { ScriptSystem } from '../systems/ScriptSystem';
import { NetworkSystem } from '../systems/NetworkSystem';
import { GameRenderer } from '../rendering/GameRenderer';
import { CodeEngine } from '../CodeEngine';
import type { ShipState } from '../entities/ShipState';
import { createShipState } from '../entities/ShipState';
import { createResourceBoxState } from '../entities/ResourceBoxState';
import { createResourceState } from '../entities/ResourceState';

export interface GameEngineConfig {
  playerColor?: number;
  playerShape?: 'rect' | 'triangle' | 'diamond' | 'hexagon';
  playerPixelData?: number[];
  room?: string;
  opponentData?: any;
  isPreview?: boolean;
  onStateUpdate?: (state: GameStateSnapshot) => void;
  onGameOver?: (winner: 'player' | 'enemy') => void;
}

export interface GameStateSnapshot {
  playerHp: number;
  enemyHp: number;
  playerCharge: number;
  playerCost: number;
  selectedSlot: number;
  unlockedSlots: number;
  compression: number;
}

function createDefaultShipPixels(baseColor: number): number[] {
  const p = baseColor;
  const c = 0x88ccff; // cockpit
  const _ = -1; // transparent
  const e = 0xffa500; // engine
  const grid = [
    [_, _, _, _, _, _, _, p, p, _, _, _, _, _, _, _],
    [_, _, _, _, _, _, p, c, c, p, _, _, _, _, _, _],
    [_, _, _, _, _, p, p, c, c, p, p, _, _, _, _, _],
    [_, _, _, _, _, p, p, p, p, p, p, _, _, _, _, _],
    [_, _, _, _, p, p, p, p, p, p, p, p, _, _, _, _],
    [_, _, _, p, p, p, p, p, p, p, p, p, p, _, _, _],
    [_, _, p, p, _, p, p, p, p, p, p, _, p, p, _, _],
    [_, p, p, _, _, p, p, p, p, p, p, _, _, p, p, _],
    [p, p, _, _, _, p, p, p, p, p, p, _, _, _, p, p],
    [p, p, _, _, _, p, p, p, p, p, p, _, _, _, p, p],
    [p, p, p, _, _, p, p, p, p, p, p, _, _, p, p, p],
    [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
    [_, _, p, p, p, _, p, p, p, p, _, p, p, p, _, _],
    [_, _, _, p, _, _, _, p, p, _, _, _, p, _, _, _],
    [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
    [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
  ];
  return grid.flat();
}

export class GameEngine {
  private readonly WORLD_WIDTH = 800;
  private readonly WORLD_HEIGHT = 1000;
  private readonly FIXED_TIME_STEP = 1000 / 60;

  private eventBus: EventBus;
  private state: GameState;
  private entityManager: EntityManager;
  private renderer: GameRenderer;
  private inputSystem: InputSystem;
  private physicsSystem: PhysicsSystem;
  private scriptSystem: ScriptSystem;
  private networkSystem: NetworkSystem;

  private ticker: Ticker;
  private accumulator = 0;
  private destroyed = false;

  private onStateUpdate?: (state: GameStateSnapshot) => void;
  private onGameOver?: (winner: 'player' | 'enemy') => void;

  constructor() {
    this.eventBus = new EventBus();
    this.state = new GameState(this.WORLD_WIDTH, this.WORLD_HEIGHT);
    this.entityManager = new EntityManager();
    this.renderer = new GameRenderer();
    this.inputSystem = new InputSystem();
    this.physicsSystem = new PhysicsSystem(this.eventBus);
    this.scriptSystem = new ScriptSystem();
    this.networkSystem = new NetworkSystem(this.eventBus);
    this.ticker = new Ticker();

    this.setupEventListeners();
  }

  public async init(container: HTMLElement, config: GameEngineConfig = {}): Promise<void> {
    this.onStateUpdate = config.onStateUpdate;
    this.onGameOver = config.onGameOver;
    this.state.isPreview = config.isPreview ?? false;
    this.state.room = config.room;
    this.state.opponentCode = config.opponentData?.bulletCode ?? '';

    // 機体の初期化
    this.state.playerShip = createShipState(
      this.WORLD_WIDTH / 2, this.WORLD_HEIGHT - 100,
      true,
      config.playerColor ?? 0x10b981,
      config.playerShape ?? 'rect',
      config.playerPixelData ?? createDefaultShipPixels(config.playerColor ?? 0x10b981),
    );
    this.state.enemyShip = createShipState(
      this.WORLD_WIDTH / 2, 100,
      false,
      0xf43f5e,
      'rect',
      createDefaultShipPixels(0xf43f5e)
    );

    // 最初のリソースボックスを生成
    const box = createResourceBoxState(0, this.WORLD_HEIGHT / 2, 2);
    this.state.resourceBoxes.push(box);

    // Renderer 初期化
    await this.renderer.init(container, this.WORLD_WIDTH, this.WORLD_HEIGHT, this.eventBus, this.entityManager);

    if (this.destroyed) return;

    // ネットワーク接続
    if (config.room) {
      await this.networkSystem.connect(config.room);
    }

    // InputSystem のキーリスナーを登録
    this.inputSystem.attach();

    // メインループ開始
    this.ticker.add((ticker) => this.tick(ticker.elapsedMS));
    this.ticker.start();
  }

  public start(codes: string[]): void {
    this.state.playerCodes = codes;
    codes.forEach((code, i) => {
      if (!code) { this.state.compiledPlayerFns[i] = null; this.state.playerCosts[i] = 0; return; }
      const result = CodeEngine.parseAndCompile(code);
      if (result.success) {
        this.state.compiledPlayerFns[i] = result.compiledFn ?? null;
        this.state.playerCosts[i] = result.tokenCount;
      } else {
        this.state.compiledPlayerFns[i] = null;
        this.state.playerCosts[i] = 0;
      }
    });
    this.state.isRunning = true;
  }

  public pause(): void {
    this.state.isRunning = false;
  }

  public fireBullet(slotOverride?: number): void {
    const slot = slotOverride !== undefined && slotOverride >= 0
      ? slotOverride
      : this.state.playerShip.selectedSlot;
    if (slot >= this.state.playerShip.unlockedSlots) return;
    if (this.state.playerShip.charge > 0) return;

    const cost = this.state.playerCosts[slot];
    this.state.playerShip.charge = 30 + cost * 2;

    const bullet = this.entityManager.spawnBullet(
      this.state,
      this.state.playerShip.x,
      this.state.playerShip.y - 30,
      true,
      this.state.enemyShip.id,
      this.state.compiledPlayerFns[slot] ?? null,
    );

    this.entityManager.spawnExplosion(this.state, this.state.playerShip.x, this.state.playerShip.y - 20, 0x00e5ff, 5);

    this.eventBus.emit('BULLET_FIRED', { bulletId: bullet.id, isPlayerOwned: true });

    if (this.state.room) {
      this.networkSystem.emitPlayerFire(this.state.room);
    }
  }

  public setCompression(val: number): void {
    this.state.compressionFactor = Math.max(0, Math.min(0.4, val));
    const s = this.state;
    s.playerShip.y = this.WORLD_HEIGHT - 100 - this.WORLD_HEIGHT * s.compressionFactor;
    s.enemyShip.y = 100 + this.WORLD_HEIGHT * s.compressionFactor;
  }

  public updatePlayerSkin(pixelData: number[], color?: number, shape?: string): void {
    const ship = this.state.playerShip;
    if (!ship) return;
    ship.pixelData = pixelData;
    if (color !== undefined) ship.color = color;
    if (shape) ship.shape = shape as ShipState['shape'];
    // スプライトを再生成させるためにIDを使って削除
    this.renderer.removeSprite(ship.id);
  }

  public destroy(): void {
    this.destroyed = true;
    this.ticker.destroy();
    this.inputSystem.detach();
    this.renderer.destroy();
    this.eventBus.clear();
  }

  // ---- Private ----

  private tick(deltaMs: number): void {
    if (!this.state.isRunning) {
      // 非アクティブでもレンダリングは続ける（プレビュー等）
      this.renderer.render(this.state, 1, deltaMs);
      return;
    }

    this.accumulator += deltaMs;
    // アキュムレータの上限（5フレーム相当）でスパイラル・オブ・デスを防ぐ
    if (this.accumulator > this.FIXED_TIME_STEP * 5) {
      this.accumulator = this.FIXED_TIME_STEP * 5;
    }

    while (this.accumulator >= this.FIXED_TIME_STEP) {
      this.fixedUpdate();
      this.accumulator -= this.FIXED_TIME_STEP;
    }

    const alpha = this.accumulator / this.FIXED_TIME_STEP;
    this.renderer.render(this.state, alpha, deltaMs);
  }

  private fixedUpdate(): void {
    const state = this.state;
    state.tick++;

    // 1. 入力処理
    const commands = this.inputSystem.pollCommands(state.playerShip.unlockedSlots);
    if (commands.moveLeft) state.playerShip.vx = -state.playerShip.speed;
    else if (commands.moveRight) state.playerShip.vx = state.playerShip.speed;

    if (commands.selectSlot !== null) state.playerShip.selectedSlot = commands.selectSlot;
    if (commands.fire !== null) {
      const slot = commands.fire === -1 ? state.playerShip.selectedSlot : commands.fire;
      this.fireBulletInternal(slot);
    }

    // ネットワーク: 移動を送信
    if (state.playerShip.vx !== 0 && state.room) {
      this.networkSystem.emitPlayerMove(state.room, state.playerShip.x);
    }

    // チャージ減算
    if (state.playerShip.charge > 0) state.playerShip.charge--;

    // スペース圧縮
    if (!state.isPreview) {
      state.compressionFactor = Math.min(0.4, state.compressionFactor + 0.0001);
      state.playerShip.y = this.WORLD_HEIGHT - 100 - this.WORLD_HEIGHT * state.compressionFactor;
      state.enemyShip.y = 100 + this.WORLD_HEIGHT * state.compressionFactor;
    }

    // 2. スクリプト実行（弾の挙動決定）
    this.scriptSystem.fixedUpdate(state);

    // 3. 物理演算 + 当たり判定
    const toDestroy = this.physicsSystem.fixedUpdate(state);

    // 破壊処理
    for (const bullet of toDestroy.bullets) {
      this.renderer.removeSprite(bullet.id);
      this.entityManager.destroyBullet(state, bullet);
    }
    for (const box of toDestroy.boxes) {
      this.renderer.removeSprite(box.id);
      const vy = 4; // 仮: ボックス破壊後のリソースはとりあえずプレイヤーへ
      // どちらの弾が当てたかを判定するのが複雑なのでEventで受け取る想定
      const idx = state.resourceBoxes.indexOf(box);
      if (idx !== -1) state.resourceBoxes.splice(idx, 1);
      const res = createResourceState(box.x, box.y, vy, true);
      state.resources.push(res);
      this.entityManager.spawnExplosion(state, box.x, box.y, 0xeab308, 15);
      // 次のボックスを生成
      const newBox = createResourceBoxState(0, state.worldHeight / 2, 2);
      state.resourceBoxes.push(newBox);
    }
    for (const res of toDestroy.resources) {
      this.renderer.removeSprite(res.id);
      const idx = state.resources.indexOf(res);
      if (idx !== -1) state.resources.splice(idx, 1);
    }

    // 4. 敵AI（オフラインのみ）
    if (!state.room) {
      this.runEnemyAI();
    }

    // 5. パーティクル更新
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) {
        this.renderer.removeSprite(p.id);
        this.entityManager.destroyParticle(state, p);
      }
    }

    // 6. 勝敗判定
    if (state.isPreview) {
      if (state.enemyShip.hp <= 0) state.enemyShip.hp = 100;
      if (state.playerShip.hp <= 0) state.playerShip.hp = 100;
    } else {
      if (state.enemyShip.hp <= 0) {
        state.isRunning = false;
        this.onGameOver?.('player');
        this.eventBus.emit('GAME_OVER', { winner: 'player' });
      } else if (state.playerShip.hp <= 0) {
        state.isRunning = false;
        this.onGameOver?.('enemy');
        this.eventBus.emit('GAME_OVER', { winner: 'enemy' });
      }
    }

    // 7. UI コールバック
    this.onStateUpdate?.({
      playerHp: state.playerShip.hp,
      enemyHp: state.enemyShip.hp,
      playerCharge: state.playerShip.charge,
      playerCost: state.playerCosts[state.playerShip.selectedSlot],
      selectedSlot: state.playerShip.selectedSlot,
      unlockedSlots: state.playerShip.unlockedSlots,
      compression: state.compressionFactor,
    });
  }

  private fireBulletInternal(slot: number): void {
    if (slot >= this.state.playerShip.unlockedSlots) return;
    if (this.state.playerShip.charge > 0) return;
    this.fireBullet(slot);
  }

  private runEnemyAI(): void {
    const s = this.state;
    if (s.enemyShip.vx === 0) s.enemyShip.vx = s.enemyShip.speed;
    if (s.enemyShip.x <= 100) s.enemyShip.vx = s.enemyShip.speed;
    if (s.enemyShip.x >= this.WORLD_WIDTH - 100) s.enemyShip.vx = -s.enemyShip.speed;

    // 敵は一定間隔で発射
    if (s.tick % Math.floor(120 / s.enemyUnlockedSlots) === 0) {
      this.fireEnemyBullet();
    }
  }

  private fireEnemyBullet(): void {
    const s = this.state;
    let compiledFn = null;
    if (s.opponentCode) {
      const result = CodeEngine.parseAndCompile(s.opponentCode);
      if (result.success && result.compiledFn) {
        const originalFn = result.compiledFn;
        // 敵弾はYを反転させる
        compiledFn = (ctx: any) => { originalFn.call(ctx, ctx); ctx.vy = Math.abs(ctx.vy); };
      }
    }
    const bullet = this.entityManager.spawnBullet(
      s, s.enemyShip.x, s.enemyShip.y + 30, false, s.playerShip.id, compiledFn,
    );
    if (!compiledFn) { bullet.vx = 0; bullet.vy = 5; }
    this.eventBus.emit('BULLET_FIRED', { bulletId: bullet.id, isPlayerOwned: false });
  }

  private setupEventListeners(): void {
    this.eventBus.on('RESOURCE_COLLECTED', (payload) => {
      if (payload.isPlayerTarget) {
        if (this.state.playerShip.unlockedSlots < 3) {
          this.state.playerShip.unlockedSlots++;
          this.eventBus.emit('SLOT_UNLOCKED', { slot: this.state.playerShip.unlockedSlots - 1, isPlayer: true });
        }
      } else {
        if (this.state.enemyUnlockedSlots < 3) {
          this.state.enemyUnlockedSlots++;
          this.eventBus.emit('SLOT_UNLOCKED', { slot: this.state.enemyUnlockedSlots - 1, isPlayer: false });
        }
      }
    });

    this.eventBus.on('ENTITY_DESTROYED', (payload) => {
       if (payload.color) {
         this.entityManager.spawnExplosion(this.state, payload.x, payload.y, payload.color, 8);
       }
    });
  }
}
