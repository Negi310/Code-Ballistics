import { SpatialHashGrid } from './SpatialHashGrid';
import { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';
import type { BulletState } from '../entities/BulletState';
import type { ResourceBoxState } from '../entities/ResourceBoxState';
import type { ResourceState } from '../entities/ResourceState';

export class PhysicsSystem {
  private static readonly BULLET_TRAIL_MAX_POINTS = 7;
  private grid = new SpatialHashGrid(80);
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  public fixedUpdate(state: GameState): BulletsToDestroy {
    const world = { w: state.worldWidth, h: state.worldHeight };
    const toDestroyBullets: BulletState[] = [];
    const toDestroyResources: ResourceState[] = [];
    const toDestroyBoxes: ResourceBoxState[] = [];

    // --- 座標更新 + 画面端ワープ（機体/箱） ---
    for (const ship of [state.playerShip, state.enemyShip]) {
      ship.x += ship.vx;
      if (ship.x < 0) ship.x = world.w;
      if (ship.x > world.w) ship.x = 0;
    }
    for (const box of state.resourceBoxes) {
      box.x += box.vx;
      const halfWidth = box.width / 2;
      const movedOutLeft = box.vx < 0 && box.x < -halfWidth;
      const movedOutRight = box.vx > 0 && box.x > world.w + halfWidth;
      if (movedOutLeft || movedOutRight) {
        toDestroyBoxes.push(box);
      }
    }
    for (const res of state.resources) {
      res.y += res.vy;
      res.rotation += 0.05;
    }

    // --- 弾の移動 --- 
    for (const bullet of state.bullets) {
      this.pushTrailPoint(bullet);
      bullet.x += bullet.vx;
      bullet.y += bullet.vy;
    }

    // --- Spatial Hash Grid 構築 ---
    this.grid.clear();
    this.grid.insert(state.playerShip);
    this.grid.insert(state.enemyShip);
    for (const box of state.resourceBoxes) this.grid.insert(box);
    for (const res of state.resources) this.grid.insert(res);

    // --- 弾の衝突判定 ---
    for (const bullet of state.bullets) {
      if (bullet.lifeFrames !== null && bullet.frameCount >= bullet.lifeFrames) {
        toDestroyBullets.push(bullet);
        continue;
      }

      if (bullet.y < 0 || bullet.y > world.h) {
        toDestroyBullets.push(bullet);
        continue;
      }

      const potentials = this.grid.getNearby(bullet.x, bullet.y);
      let hit = false;

      for (const target of potentials) {
        if (!this.checkCollision(bullet, target)) continue;

        if (bullet.isPlayerOwned && target.id === state.enemyShip.id) {
          state.enemyShip.hp = 0;
          this.eventBus.emit('ENTITY_HIT', { bulletId: bullet.id, targetId: target.id, damage: bullet.damage, x: bullet.x, y: bullet.y, color: 0xff5a6b, isPlayerImpact: false });
          this.eventBus.emit('ENTITY_DESTROYED', { entityId: target.id, x: bullet.x, y: bullet.y, color: 0xf43f5e, isPlayer: false });
          hit = true;
          break;
        }
        if (!bullet.isPlayerOwned && target.id === state.playerShip.id) {
          state.playerShip.hp = 0;
          this.eventBus.emit('ENTITY_HIT', { bulletId: bullet.id, targetId: target.id, damage: bullet.damage, x: bullet.x, y: bullet.y, color: 0x22d3ee, isPlayerImpact: true });
          this.eventBus.emit('ENTITY_DESTROYED', { entityId: target.id, x: bullet.x, y: bullet.y, color: 0x10b981, isPlayer: true });
          hit = true;
          break;
        }
        if (target.type === 'RESOURCE_BOX') {
          const box = target as ResourceBoxState;
          box.hp -= bullet.damage;
          box.lastHitByPlayer = bullet.isPlayerOwned;
          box.hitOffsetY = Math.min(box.hitOffsetY, 0);
          box.hitVelocityY = -3.3;
          this.eventBus.emit('ENTITY_HIT', {
            bulletId: bullet.id,
            targetId: box.id,
            damage: bullet.damage,
            x: bullet.x,
            y: bullet.y,
            color: bullet.isPlayerOwned ? 0xffc72c : 0xf15bff,
            isPlayerImpact: bullet.isPlayerOwned,
          });
          if (box.hp <= 0) {
            toDestroyBoxes.push(box);
            this.eventBus.emit('ENTITY_DESTROYED', { entityId: box.id, x: box.x, y: box.y, color: 0xeab308, isPlayer: false });
          }
          hit = true;
          break;
        }
      }

      if (hit) toDestroyBullets.push(bullet);
    }

    // --- リソース回収判定 ---
    for (const res of state.resources) {
      const target = res.isPlayerTarget ? state.playerShip : state.enemyShip;
      if (this.checkCollision(res, target)) {
        toDestroyResources.push(res);
        this.eventBus.emit('RESOURCE_COLLECTED', { entityId: res.id, isPlayerTarget: res.isPlayerTarget });
      } else if (res.y < 0 || res.y > world.h) {
        toDestroyResources.push(res);
      }
    }

    return { bullets: toDestroyBullets, resources: toDestroyResources, boxes: toDestroyBoxes };
  }

  private checkCollision(a: { x: number; y: number; width: number }, b: { x: number; y: number; width: number }): boolean {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) < (a.width / 2 + b.width / 2);
  }

  private pushTrailPoint(bullet: BulletState): void {
    const points = bullet.trailPoints;
    const lastPoint = points[points.length - 1];
    if (!lastPoint) {
      points.push({ x: bullet.x, y: bullet.y });
      return;
    }

    const dx = bullet.x - lastPoint.x;
    const dy = bullet.y - lastPoint.y;
    if (dx * dx + dy * dy < 4) return;

    points.push({ x: bullet.x, y: bullet.y });
    if (points.length > PhysicsSystem.BULLET_TRAIL_MAX_POINTS) {
      points.shift();
    }
  }
}

export interface BulletsToDestroy {
  bullets: BulletState[];
  resources: ResourceState[];
  boxes: ResourceBoxState[];
}
