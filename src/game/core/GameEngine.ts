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
import type { BulletScriptContext } from '../entities/BulletState';
import { createShipState } from '../entities/ShipState';
import { createResourceBoxState } from '../entities/ResourceBoxState';
import { createDefaultShipPixels } from '../../utils/pixelArt';
import { createResourceState } from '../entities/ResourceState';
import { publishGameFrame, type GameStateSnapshot, type GameWinner } from './gameFrame';
import {
  createAuthoritativeShotSeed,
  createEnemyAiRandom,
  createResourceRandom,
} from './shotRandom.ts';
import { createCanonicalMirrorContext } from './canonicalMirror.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

export type { GameStateSnapshot } from './gameFrame';

export interface OpponentData {
  username?: string;
  characterId?: string;
  bulletCode?: string;
  bulletCodes?: string[];
}

export interface GameEngineConfig {
  playerColor?: number;
  playerShape?: 'rect' | 'triangle' | 'diamond' | 'hexagon';
  playerPixelData?: number[];
  room?: string;
  seed?: string;
  isPlayer1?: boolean;
  opponentData?: OpponentData;
  isPreview?: boolean;
  onStateUpdate?: (state: GameStateSnapshot) => void;
  onGameOver?: (winner: GameWinner, snapshot: GameStateSnapshot) => void;
}



export class GameEngine {
  private readonly WORLD_WIDTH = 1040;
  private readonly WORLD_HEIGHT = 1000;
  private readonly FIXED_TIME_STEP = 1000 / 60;
  private readonly RESOURCE_BOX_TARGET_COUNT = 3;
  private readonly RESOURCE_BOX_SPAWN_Y_JITTER = 110;
  private readonly RESOURCE_BOX_SPEED_MIN = 0.55;
  private readonly RESOURCE_BOX_SPEED_MAX = 1.65;
  private readonly RESOURCE_DROP_SPEED = 2.15;
  private readonly RESOURCE_BOX_PROFILES = [
    { hp: 10, durabilityLevel: 1, label: 'RAM' },
    { hp: 20, durabilityLevel: 2, label: 'CACHE' },
    { hp: 30, durabilityLevel: 3, label: 'BUS' },
    { hp: 40, durabilityLevel: 4, label: 'NODE' },
    { hp: 40, durabilityLevel: 4, label: 'CORE' },
  ] as const;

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
  private lastNetworkStateTick = -1;
  private resourceRandom: () => number = Math.random;
  private enemyAiRandom: () => number = Math.random;
  private matchSeed = '';
  private authoritativeMatchSeed: string | undefined;
  private offlineShotSequence = 0;
  private playerFireRequestPending = false;
  private readonly seenRemoteShotSequences = new Set<number>();
  private mirrorCanonicalWorld = false;
  private scriptsInitialized = false;

  private onStateUpdate?: (state: GameStateSnapshot) => void;
  private onGameOver?: (winner: GameWinner, snapshot: GameStateSnapshot) => void;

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
    this.authoritativeMatchSeed = config.room ? config.seed : undefined;
    this.matchSeed = config.seed ?? `local:${createRuntimeId()}`;
    this.resourceRandom = createResourceRandom(this.matchSeed);
    this.enemyAiRandom = createEnemyAiRandom(this.matchSeed);
    this.mirrorCanonicalWorld = Boolean(config.room && config.isPlayer1 === false);
    this.state.enemyCodes = Array.isArray(config.opponentData?.bulletCodes)
      ? config.opponentData.bulletCodes.slice(0, 3)
      : [config.opponentData?.bulletCode ?? '', '', ''];

    // 機体の初期化
    this.state.playerShip = createShipState(
      this.WORLD_WIDTH / 2, this.WORLD_HEIGHT - 100,
      true,
      config.playerColor ?? 0x10b981,
      config.playerShape ?? 'rect',
      config.playerPixelData ?? createDefaultShipPixels(config.playerShape ?? 'triangle', config.playerColor ?? 0x10b981),
    );
    this.state.enemyShip = createShipState(
      this.WORLD_WIDTH / 2, 100,
      false,
      0xf43f5e,
      'rect',
      createDefaultShipPixels('triangle', 0xf43f5e)
    );

    // 最初のリソースボックスを生成
    this.ensureResourceBoxes();

    // Attach the socket listener before the potentially slow renderer setup so
    // a faster peer's opening shot is buffered instead of lost.
    if (config.room) {
      await this.networkSystem.connect(config.room);
      if (this.destroyed) return;
    }

    // Renderer 初期化
    await this.renderer.init(container, this.WORLD_WIDTH, this.WORLD_HEIGHT, this.eventBus, this.entityManager);

    if (this.destroyed) return;

    // InputSystem のキーリスナーを登録
    this.inputSystem.attach();

    // メインループ開始
    this.ticker.add((ticker) => this.tick(ticker.elapsedMS));
    this.ticker.start();
  }

  public start(codes: string[]): void {
    const normalizedCodes = [codes[0] ?? '', codes[1] ?? '', codes[2] ?? ''];
    const scriptsChanged = !this.scriptsInitialized
      || normalizedCodes.some((code, index) => code !== this.state.playerCodes[index]);
    if (!scriptsChanged) {
      this.state.isRunning = true;
      return;
    }

    this.scriptsInitialized = true;
    this.state.playerCodes = normalizedCodes;
    const enemySourceCodes = this.state.room && this.state.enemyCodes.some(Boolean)
      ? this.state.enemyCodes
      : [...normalizedCodes]; // オフラインはミラーマッチ
    normalizedCodes.forEach((code, i) => {
      const playerResult = code ? CodeEngine.parseAndCompile(code) : null;
      if (playerResult?.success && playerResult.compiledFn) {
        this.state.compiledPlayerFns[i] = playerResult.compiledFn;
        this.state.playerCosts[i] = playerResult.tokenCount;
      } else {
        this.state.compiledPlayerFns[i] = null;
        this.state.playerCosts[i] = 0;
      }

      const enemyCode = enemySourceCodes[i] ?? '';
      const enemyResult = enemyCode ? CodeEngine.parseAndCompile(enemyCode) : null;
      if (enemyResult?.success && enemyResult.compiledFn) {
        const originalFn = enemyResult.compiledFn;
        this.state.compiledEnemyFns[i] = (context: BulletScriptContext) => {
          const canonicalContext = createCanonicalMirrorContext(
            context,
            this.WORLD_WIDTH,
            this.WORLD_HEIGHT,
          );
          originalFn(canonicalContext);
        };
        this.state.enemyCosts[i] = enemyResult.tokenCount;
      } else {
        this.state.compiledEnemyFns[i] = null;
        this.state.enemyCosts[i] = 0;
      }
    });
    this.state.isRunning = true;
  }

  public pause(): void {
    this.state.isRunning = false;
  }

  public resume(): void {
    this.state.isRunning = true;
  }

  public fireBullet(slotOverride?: number): void {
    const slot = slotOverride !== undefined && slotOverride >= 0
      ? slotOverride
      : this.state.playerShip.selectedSlot;
    if (!Number.isInteger(slot) || slot < 0) return;
    if (slot >= this.state.playerShip.unlockedSlots) return;
    if (this.state.playerShip.charge > 0) return;

    if (this.state.room) {
      if (this.playerFireRequestPending) return;
      this.playerFireRequestPending = true;
      const room = this.state.room;
      const shotX = this.state.playerShip.x;
      void this.networkSystem.emitPlayerFire(room, slot, shotX).then((ack) => {
        this.playerFireRequestPending = false;
        if (this.destroyed) return;
        if (!ack.ok || !ack.shotSeed || !this.isExpectedShotSeed(ack.shotSeed, ack.shotSequence)) {
          this.eventBus.emit('NOTIFICATION', {
            message: `SHOT REJECTED: ${ack.error ?? 'INVALID SEED'}`,
            color: 0xf59e0b,
          });
          return;
        }
        this.spawnPlayerBullet(slot, shotX, ack.shotSeed);
      });
      return;
    }

    this.spawnPlayerBullet(slot, this.state.playerShip.x, this.nextOfflineShotSeed('player'));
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
    this.networkSystem.dispose();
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

    this.applyRemoteEvents();

    // 1. 入力処理
    const commands = this.inputSystem.pollCommands(state.playerShip.unlockedSlots);
    if (commands.moveLeft) state.playerShip.vx = -state.playerShip.speed;
    else if (commands.moveRight) state.playerShip.vx = state.playerShip.speed;
    else state.playerShip.vx = 0;

    if (commands.selectSlot !== null) state.playerShip.selectedSlot = commands.selectSlot;
    if (commands.fire !== null) {
      const slot = commands.fire === -1 ? state.playerShip.selectedSlot : commands.fire;
      this.fireBulletInternal(slot);
    }

    if (state.room && state.tick - this.lastNetworkStateTick >= 3) {
      this.lastNetworkStateTick = state.tick;
      this.networkSystem.emitPlayerState(state.room, {
        x: state.playerShip.x,
        vx: state.playerShip.vx,
        selectedSlot: state.playerShip.selectedSlot,
        unlockedSlots: state.playerShip.unlockedSlots,
        charge: state.playerShip.charge,
        tick: state.tick,
      });
    }

    // チャージ減算
    if (state.playerShip.charge > 0) state.playerShip.charge--;
    if (state.enemyShip.charge > 0) state.enemyShip.charge--;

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
      const idx = state.resourceBoxes.indexOf(box);
      if (idx !== -1) state.resourceBoxes.splice(idx, 1);
      if (box.hp <= 0) {
        const isPlayerTarget = box.lastHitByPlayer ?? true;
        const vy = isPlayerTarget ? this.RESOURCE_DROP_SPEED : -this.RESOURCE_DROP_SPEED;
        const res = createResourceState(box.x, box.y, vy, isPlayerTarget);
        state.resources.push(res);
        this.entityManager.spawnExplosion(state, box.x, box.y, 0xeab308, 15);
      }
    }
    for (const res of toDestroy.resources) {
      this.renderer.removeSprite(res.id);
      const idx = state.resources.indexOf(res);
      if (idx !== -1) state.resources.splice(idx, 1);
    }

    this.ensureResourceBoxes();
    this.updateResourceBoxHitAnimation();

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
    let winner: GameWinner | null = null;
    if (state.isPreview) {
      if (state.enemyShip.hp <= 0) state.enemyShip.hp = 100;
      if (state.playerShip.hp <= 0) state.playerShip.hp = 100;
    } else {
      if (state.enemyShip.hp <= 0) {
        state.isRunning = false;
        winner = 'player';
      } else if (state.playerShip.hp <= 0) {
        state.isRunning = false;
        winner = 'enemy';
      }
    }

    // 7. UI/result callbacks share the exact same frame snapshot.
    const snapshot: GameStateSnapshot = {
      playerHp: state.playerShip.hp,
      enemyHp: state.enemyShip.hp,
      playerCharge: state.playerShip.charge,
      playerCost: state.playerCosts[state.playerShip.selectedSlot],
      playerSlotCosts: [...state.playerCosts],
      selectedSlot: state.playerShip.selectedSlot,
      unlockedSlots: state.playerShip.unlockedSlots,
      enemyCharge: state.enemyShip.charge,
      enemyCost: state.enemyCosts[state.enemyShip.selectedSlot] ?? 0,
      enemySlotCosts: [...state.enemyCosts],
      enemySelectedSlot: state.enemyShip.selectedSlot,
      enemyUnlockedSlots: state.enemyUnlockedSlots,
      compression: state.compressionFactor,
    };
    publishGameFrame(snapshot, winner, this.onStateUpdate, this.onGameOver);
    if (winner) this.eventBus.emit('GAME_OVER', { winner });
  }

  private fireBulletInternal(slot: number): void {
    if (slot >= this.state.playerShip.unlockedSlots) return;
    if (this.state.playerShip.charge > 0) return;
    this.fireBullet(slot);
  }

  private spawnPlayerBullet(slot: number, shotX: number, shotSeed: string): void {
    const cost = this.state.playerCosts[slot] ?? 0;
    this.reserveRootBulletSlot();

    const bullet = this.entityManager.spawnBullet(
      this.state,
      shotX,
      this.state.playerShip.y - 30,
      true,
      this.state.enemyShip.id,
      this.state.compiledPlayerFns[slot] ?? null,
      0,
      true,
      null,
      null,
      shotSeed,
    );
    if (!bullet) return;

    this.state.playerShip.charge = 30 + cost * 2;

    this.entityManager.spawnExplosion(
      this.state,
      shotX,
      this.state.playerShip.y - 20,
      0x00e5ff,
      5,
    );
    this.eventBus.emit('BULLET_FIRED', { bulletId: bullet.id, isPlayerOwned: true });
  }

  private nextOfflineShotSeed(owner: 'player' | 'enemy'): string {
    this.offlineShotSequence++;
    return `${this.matchSeed}:offline:${owner}:${this.offlineShotSequence}`;
  }

  private isExpectedShotSeed(shotSeed: string, shotSequence: number | undefined): boolean {
    if (shotSeed.length === 0 || shotSeed.length > 256) return false;
    if (!Number.isSafeInteger(shotSequence) || (shotSequence ?? 0) < 1) return false;
    if (!this.authoritativeMatchSeed) return true;
    return shotSeed === createAuthoritativeShotSeed(this.authoritativeMatchSeed, shotSequence!);
  }

  private rememberRemoteShotSequence(shotSequence: number): void {
    this.seenRemoteShotSequences.add(shotSequence);
    while (this.seenRemoteShotSequences.size > 1024) {
      const oldest = this.seenRemoteShotSequences.values().next().value;
      if (oldest === undefined) break;
      this.seenRemoteShotSequences.delete(oldest);
    }
  }

  private runEnemyAI(): void {
    const s = this.state;
    if (s.enemyShip.vx === 0) s.enemyShip.vx = s.enemyShip.speed;
    if (s.enemyShip.x <= 100) s.enemyShip.vx = s.enemyShip.speed;
    if (s.enemyShip.x >= s.worldWidth - 100) s.enemyShip.vx = -s.enemyShip.speed;

    // 敵のチャージが溜まっていない、かつ一定間隔で発射
    if (s.enemyShip.charge <= 0 && s.tick % Math.floor(120 / s.enemyUnlockedSlots) === 0) {
      // アンロック済みのスロットからランダムに選択
      const slot = Math.floor(this.enemyAiRandom() * s.enemyUnlockedSlots);
      this.fireEnemyBullet(slot, this.nextOfflineShotSeed('enemy'));
    }
  }

  private applyRemoteEvents(): void {
    if (!this.state.room) return;
    const events = this.networkSystem.drainRemoteEvents();
    if (events.length === 0) return;

    const s = this.state;
    for (const event of events) {
      if (event.type === 'player_state') {
        const remoteX = Number(event.x);
        if (Number.isFinite(remoteX)) {
          s.enemyShip.x = Math.max(0, Math.min(s.worldWidth, s.worldWidth - remoteX));
        }
        const remoteVx = Number(event.vx);
        s.enemyShip.vx = Number.isFinite(remoteVx) ? -remoteVx : 0;

        const selectedSlot = Number(event.selectedSlot);
        if (Number.isInteger(selectedSlot) && selectedSlot >= 0 && selectedSlot < 3) {
          s.enemyShip.selectedSlot = selectedSlot;
        }

        const unlockedSlots = Number(event.unlockedSlots);
        if (Number.isInteger(unlockedSlots) && unlockedSlots >= 1 && unlockedSlots <= 3) {
          s.enemyUnlockedSlots = unlockedSlots;
          s.enemyShip.unlockedSlots = unlockedSlots;
        }

        const charge = Number(event.charge);
        if (Number.isFinite(charge) && charge >= 0) {
          s.enemyShip.charge = charge;
        }
      }

      if (event.type === 'player_fire') {
        const slot = Number(event.slot);
        const shotSequence = Number(event.shotSequence);
        const shotSeed = typeof event.shotSeed === 'string' ? event.shotSeed : '';
        if (
          Number.isInteger(slot)
          && slot >= 0
          && slot < 3
          && Number.isSafeInteger(shotSequence)
          && shotSequence >= 1
          && !this.seenRemoteShotSequences.has(shotSequence)
          && this.isExpectedShotSeed(shotSeed, shotSequence)
        ) {
          this.rememberRemoteShotSequence(shotSequence);
          const remoteX = Number(event.x);
          if (Number.isFinite(remoteX)) {
            s.enemyShip.x = Math.max(0, Math.min(s.worldWidth, s.worldWidth - remoteX));
          }
          this.fireEnemyBullet(slot, shotSeed);
        }
      }
    }
  }

  private fireEnemyBullet(slot: number, shotSeed: string): void {
    const s = this.state;
    const cost = s.enemyCosts[slot] ?? 0;
    const compiledFn = s.compiledEnemyFns[slot] ?? null;

    this.reserveRootBulletSlot();

    const bullet = this.entityManager.spawnBullet(
      s, s.enemyShip.x, s.enemyShip.y + 30, false, s.playerShip.id, compiledFn,
      0, true, null, null, shotSeed,
    );
    if (!bullet) return;

    s.enemyShip.selectedSlot = slot;
    s.enemyShip.charge = 30 + cost * 2;
    
    // スクリプトがない場合のデフォルトの挙動
    if (!compiledFn) { bullet.vx = 0; bullet.vy = 5; }
    
    // 発射エフェクト
    this.entityManager.spawnExplosion(s, s.enemyShip.x, s.enemyShip.y + 20, 0xf43f5e, 5);

    this.eventBus.emit('BULLET_FIRED', { bulletId: bullet.id, isPlayerOwned: false });
  }

  private ensureResourceBoxes(): void {
    while (this.state.resourceBoxes.length < this.RESOURCE_BOX_TARGET_COUNT) {
      this.state.resourceBoxes.push(this.createRandomResourceBox());
    }
  }

  private reserveRootBulletSlot(): void {
    const evicted = this.entityManager.reserveRootBulletSlot(this.state);
    for (const bullet of evicted) this.renderer.removeSprite(bullet.id);
  }

  private updateResourceBoxHitAnimation(): void {
    for (const box of this.state.resourceBoxes) {
      if (box.hitOffsetY === 0 && box.hitVelocityY === 0) continue;

      box.hitOffsetY += box.hitVelocityY;
      box.hitVelocityY += 0.65;

      if (box.hitOffsetY >= 0) {
        box.hitOffsetY = 0;
        box.hitVelocityY = 0;
      }
    }
  }

  private createRandomResourceBox() {
    const spawnFromLeft = this.resourceRandom() < 0.5;
    const speed = this.RESOURCE_BOX_SPEED_MIN + this.resourceRandom() * (this.RESOURCE_BOX_SPEED_MAX - this.RESOURCE_BOX_SPEED_MIN);
    const activeLevels = new Set(this.state.resourceBoxes.map((box) => box.durabilityLevel));
    const availableProfiles = this.RESOURCE_BOX_PROFILES.filter((profile) => !activeLevels.has(profile.durabilityLevel));
    const profilePool = availableProfiles.length > 0 ? availableProfiles : this.RESOURCE_BOX_PROFILES;
    const profile = profilePool[Math.floor(this.resourceRandom() * profilePool.length)];
    const canonicalX = spawnFromLeft ? -32 : this.WORLD_WIDTH + 32;
    const canonicalY = this.WORLD_HEIGHT / 2 + (this.resourceRandom() * 2 - 1) * this.RESOURCE_BOX_SPAWN_Y_JITTER;
    const canonicalVx = spawnFromLeft ? speed : -speed;
    const x = this.mirrorCanonicalWorld ? this.WORLD_WIDTH - canonicalX : canonicalX;
    const y = this.mirrorCanonicalWorld ? this.WORLD_HEIGHT - canonicalY : canonicalY;
    const vx = this.mirrorCanonicalWorld ? -canonicalVx : canonicalVx;
    return createResourceBoxState(x, y, vx, profile.hp, profile.durabilityLevel, profile.label);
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
          this.state.enemyShip.unlockedSlots = this.state.enemyUnlockedSlots;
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
