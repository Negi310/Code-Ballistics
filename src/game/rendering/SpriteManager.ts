import { Graphics, type Application } from 'pixi.js';
import type { GameState } from '../core/GameState';
import type { ShipState } from '../entities/ShipState';
import type { BulletState } from '../entities/BulletState';
import type { ParticleState } from '../entities/ParticleState';
import type { ResourceBoxState } from '../entities/ResourceBoxState';
import type { ResourceState } from '../entities/ResourceState';

export class SpriteManager {
  /** EntityID -> PIXI.Graphics のマップ */
  private sprites: Map<string, Graphics> = new Map();
  private app: Application;

  constructor(app: Application) {
    this.app = app;
  }

  /**
   * GameState を受け取り、すべてのスプライトの位置・表示を同期する。
   * @param alpha Fixed Timestep の余剰時間を正規化した値 (0〜1)。補間描画に使用。
   */
  public sync(state: GameState, _alpha: number): void {
    // 機体の同期
    if (state.playerShip) this.syncShip(state.playerShip);
    if (state.enemyShip) this.syncShip(state.enemyShip);

    // 弾の同期
    for (const bullet of state.bullets) {
      if (!bullet.active) continue;
      this.syncBullet(bullet);
    }

    // パーティクルの同期
    for (const p of state.particles) {
      if (!p.active) continue;
      this.syncParticle(p);
    }

    // リソースボックスの同期
    for (const box of state.resourceBoxes) {
      if (!box.active) continue;
      this.syncResourceBox(box);
    }

    // リソースの同期
    for (const res of state.resources) {
      if (!res.active) continue;
      this.syncResource(res);
    }
  }

  /** 指定IDのスプライトを削除 */
  public removeSprite(id: string): void {
    const g = this.sprites.get(id);
    if (g) {
      this.app.stage.removeChild(g);
      g.destroy();
      this.sprites.delete(id);
    }
  }

  /** すべてのスプライトを削除 */
  public clear(): void {
    for (const [, g] of this.sprites) {
      this.app.stage.removeChild(g);
      g.destroy();
    }
    this.sprites.clear();
  }

  private syncShip(ship: ShipState): void {
    let g = this.sprites.get(ship.id);
    if (!g) {
      g = this.createShipGraphics(ship);
      if (!ship.isPlayer) {
        g.scale.y = -1;
      }
      this.sprites.set(ship.id, g);
      this.app.stage.addChild(g);
    }
    g.position.set(ship.x, ship.y);
  }

  private createShipGraphics(ship: ShipState): Graphics {
    const g = new Graphics();
    const hw = ship.width / 2;
    const hh = ship.height / 2;

    if (ship.pixelData && ship.pixelData.length === 256) {
      const cell = ship.width / 16;
      const offset = -ship.width / 2;
      for (let py = 0; py < 16; py++) {
        for (let px = 0; px < 16; px++) {
          const colorVal = ship.pixelData[py * 16 + px];
          if (colorVal !== -1) {
            g.rect(offset + px * cell, offset + py * cell, cell, cell).fill(colorVal);
          }
        }
      }
    } else {
      switch (ship.shape) {
        case 'triangle':
          g.moveTo(0, -hh).lineTo(hw, hh).lineTo(-hw, hh).closePath().fill(ship.color);
          break;
        case 'diamond':
          g.moveTo(0, -hh).lineTo(hw, 0).lineTo(0, hh).lineTo(-hw, 0).closePath().fill(ship.color);
          break;
        case 'hexagon': {
          const r = hw;
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 2;
            const ppx = r * Math.cos(angle);
            const ppy = r * Math.sin(angle);
            if (i === 0) g.moveTo(ppx, ppy); else g.lineTo(ppx, ppy);
          }
          g.closePath().fill(ship.color);
          break;
        }
        default:
          g.rect(-hw, -hh, ship.width, ship.height).fill(ship.color);
      }
    }
    return g;
  }

  private syncBullet(bullet: BulletState): void {
    let g = this.sprites.get(bullet.id);
    if (!g) {
      g = new Graphics();
      this.sprites.set(bullet.id, g);
      this.app.stage.addChild(g);
    }
    g.clear();

    const primaryColor = bullet.isPlayerOwned ? 0x22d3ee : 0xff5a6b;
    const coreColor = bullet.isPlayerOwned ? 0xe0f2fe : 0xffedd5;
    const speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);
    const trailLength = Math.max(12, Math.min(30, speed * 3.2));
    const angle = Math.atan2(bullet.vy, bullet.vx);
    const tailX = -Math.cos(angle) * trailLength;
    const tailY = -Math.sin(angle) * trailLength;
    const radius = bullet.width / 2;
    const trailPoints = bullet.trailPoints;

    if (trailPoints.length > 1) {
      for (let i = 1; i < trailPoints.length; i++) {
        const prev = trailPoints[i - 1];
        const next = trailPoints[i];
        const progress = i / (trailPoints.length - 1);
        const alpha = 0.08 + progress * 0.2;
        const width = Math.max(1.5, radius * (0.22 + progress * 0.22));

        g.moveTo(prev.x - bullet.x, prev.y - bullet.y)
          .lineTo(next.x - bullet.x, next.y - bullet.y)
          .stroke({ color: primaryColor, width, alpha, cap: 'round' });
      }
    }

    g.moveTo(0, 0)
      .lineTo(tailX, tailY)
      .stroke({ color: primaryColor, width: radius + 4, alpha: 0.16, cap: 'round' });

    g.moveTo(0, 0)
      .lineTo(tailX * 0.82, tailY * 0.82)
      .stroke({ color: primaryColor, width: radius * 0.72, alpha: 0.58, cap: 'round' });

    g.circle(0, 0, radius + 3).fill({ color: primaryColor, alpha: 0.18 });
    g.circle(0, 0, radius).fill(primaryColor).stroke({ color: coreColor, width: 2, alpha: 0.95 });
    g.circle(0, 0, Math.max(2.4, radius * 0.42)).fill(coreColor);

    g.position.set(bullet.x, bullet.y);
  }

  private syncParticle(p: ParticleState): void {
    let g = this.sprites.get(p.id);
    if (!g) {
      g = new Graphics();
      g.circle(0, 0, p.size / 2).fill(p.color);
      this.sprites.set(p.id, g);
      this.app.stage.addChild(g);
    }
    g.position.set(p.x, p.y);
    g.alpha = Math.max(0, p.life / p.maxLife);
    g.scale.set(Math.max(0, p.life / p.maxLife));
  }

  private syncResourceBox(box: ResourceBoxState): void {
    let g = this.sprites.get(box.id);
    if (!g) {
      g = new Graphics();
      this.sprites.set(box.id, g);
      this.app.stage.addChild(g);
    }
    g.clear();
    const remainingHits = Math.max(1, Math.ceil(box.hp / 10));
    const halfW = box.width / 2;
    const halfH = box.height / 2;
    g.roundRect(-halfW, -halfH, box.width, box.height, 2).fill(0x161009).stroke({ color: 0xeab308, width: 2 });

    const pipWidth = 8;
    const pipHeight = 4;
    const gap = 3;
    const totalWidth = pipWidth * 5 + gap * 4;
    const startX = -totalWidth / 2;
    for (let i = 0; i < 5; i++) {
      const filled = i < remainingHits;
      g.rect(startX + i * (pipWidth + gap), 2, pipWidth, pipHeight)
        .fill(filled ? 0xffd54a : 0x3b2b12);
    }
    g.position.set(box.x, box.y);
  }

  private syncResource(res: ResourceState): void {
    let g = this.sprites.get(res.id);
    if (!g) {
      g = new Graphics();
      g.star(0, 0, 5, 10, 5).fill(0xeab308);
      this.sprites.set(res.id, g);
      this.app.stage.addChild(g);
    }
    g.position.set(res.x, res.y);
    g.rotation = res.rotation;
  }
}
