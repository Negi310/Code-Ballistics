import { Application } from 'pixi.js';
import { SpriteManager } from './SpriteManager';
import { EffectRenderer } from './EffectRenderer';
import type { EventBus } from '../core/EventBus';
import type { EntityManager } from '../core/EntityManager';
import type { GameState } from '../core/GameState';

export class GameRenderer {
  private app: Application;
  private spriteManager!: SpriteManager;
  private effectRenderer!: EffectRenderer;
  private initialized = false;

  constructor() {
    this.app = new Application();
  }

  public async init(
    container: HTMLElement,
    width: number,
    height: number,
    eventBus: EventBus,
    entityManager: EntityManager,
  ): Promise<void> {
    await this.app.init({
      width,
      height,
      backgroundColor: 0x0a0a0a,
      backgroundAlpha: 0,
      resolution: 1,
      autoDensity: true,
      antialias: false,
    });
    container.appendChild(this.app.canvas);
    this.spriteManager = new SpriteManager(this.app);
    this.effectRenderer = new EffectRenderer(this.app, eventBus, entityManager);
    this.initialized = true;
  }

  /**
   * ゲームの1フレームを描画する。
   * @param state 現在のGameState
   * @param alpha Fixed Timestepの余剰時間 (0〜1)
   * @param deltaMs 実際のフレーム間経過時間
   */
  public render(state: GameState, alpha: number, deltaMs: number): void {
    if (!this.initialized) return;
    this.spriteManager.sync(state, alpha);
    this.effectRenderer.update(deltaMs, state);
  }

  /** 指定IDのスプライトを削除（エンティティ消滅時） */
  public removeSprite(id: string): void {
    this.spriteManager.removeSprite(id);
  }

  public destroy(): void {
    if (!this.initialized) return;
    this.effectRenderer.destroy();
    this.spriteManager.clear();
    this.app.destroy(true, { children: true });
    this.initialized = false;
  }
}
