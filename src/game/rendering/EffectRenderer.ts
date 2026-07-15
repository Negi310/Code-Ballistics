import { Graphics, Text, type Application } from 'pixi.js';
import type { EventBus } from '../core/EventBus';
import type { EntityManager } from '../core/EntityManager';

interface NotificationEntry {
  text: Text;
  life: number;
}

interface ImpactEntry {
  life: number;
  maxLife: number;
  x: number;
  y: number;
  color: number;
  radius: number;
  rippleStretch: number;
  sparks: Array<{
    angle: number;
    speed: number;
    size: number;
    drift: number;
  }>;
}

export class EffectRenderer {
  private notifications: NotificationEntry[] = [];
  private impacts: ImpactEntry[] = [];
  private backgroundLayer: Graphics;
  private motionLayer: Graphics;
  private impactLayer: Graphics;
  private app: Application;
  private elapsed = 0;

  constructor(
    app: Application,
    eventBus: EventBus,
    _entityManager: EntityManager,
  ) {
    void _entityManager;
    this.app = app;
    this.backgroundLayer = new Graphics();
    this.motionLayer = new Graphics();
    this.impactLayer = new Graphics();
    this.app.stage.addChildAt(this.backgroundLayer, 0);
    this.app.stage.addChildAt(this.motionLayer, 1);
    this.app.stage.addChild(this.impactLayer);
    // EventBusを購読して通知を表示
    eventBus.on('SLOT_UNLOCKED', (payload) => {
      const msg = payload.isPlayer
        ? `SLOT ${payload.slot + 1} UNLOCKED!`
        : `ENEMY SLOT ${payload.slot + 1} UNLOCKED!`;
      const color = payload.isPlayer ? 0x00e5ff : 0xf43f5e;
      this.showNotification(msg, color);
    });
    eventBus.on('NOTIFICATION', (payload) => {
      if (payload.message) this.showNotification(payload.message, payload.color);
    });
    eventBus.on('ENTITY_HIT', (payload) => {
      this.spawnImpact(payload.x, payload.y, payload.color, payload.isPlayerImpact ? 34 : 28);
    });
    eventBus.on('ENTITY_DESTROYED', (payload) => {
      this.spawnImpact(payload.x, payload.y, payload.color, payload.isPlayer ? 46 : 40);
    });
  }

  /** 毎フレーム呼ぶ。通知テキストのフェードアウトと移動を処理。 */
  public update(deltaMs: number): void {
    this.elapsed += deltaMs;
    this.drawBackground();
    const deltaFrames = deltaMs / (1000 / 60);
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.life -= deltaFrames;
      n.text.alpha = Math.min(1, n.life / 20);
      n.text.y -= 0.5 * deltaFrames;
      if (n.life <= 0) {
        this.app.stage.removeChild(n.text);
        n.text.destroy();
        this.notifications.splice(i, 1);
      }
    }

    this.impactLayer.clear();
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const impact = this.impacts[i];
      impact.life -= deltaFrames;
      const t = Math.max(0, impact.life / impact.maxLife);
      const radius = impact.radius + (1 - t) * 24;
      const alpha = t * 0.58;
      const innerRadius = radius * 0.52;
      const rippleScaleY = 1 + (1 - t) * impact.rippleStretch;

      this.impactLayer.setStrokeStyle({ color: impact.color, width: 2, alpha });
      this.impactLayer.ellipse(impact.x, impact.y, radius, radius * rippleScaleY);
      this.impactLayer.stroke();

      this.impactLayer.setStrokeStyle({ color: 0xf8fafc, width: 1.1, alpha: alpha * 0.72 });
      this.impactLayer.ellipse(impact.x, impact.y, innerRadius, innerRadius * rippleScaleY * 0.96);
      this.impactLayer.stroke();

      for (const spark of impact.sparks) {
        const distance = (1 - t) * spark.speed * 16;
        const driftAngle = spark.angle + Math.PI * 0.5;
        const px = impact.x
          + Math.cos(spark.angle) * distance
          + Math.cos(driftAngle) * spark.drift * (1 - t) * 4;
        const py = impact.y
          + Math.sin(spark.angle) * distance
          + Math.sin(driftAngle) * spark.drift * (1 - t) * 4;
        const particleAlpha = alpha * 0.88;

        this.impactLayer.circle(px, py, spark.size).fill({ color: impact.color, alpha: particleAlpha });
        this.impactLayer.circle(px, py, Math.max(0.8, spark.size * 0.38)).fill({ color: 0xf8fafc, alpha: particleAlpha * 0.8 });

        const shard = spark.size * 1.7;
        this.impactLayer.poly([
          px,
          py - shard,
          px + shard * 0.72,
          py,
          px,
          py + shard,
          px - shard * 0.72,
          py,
        ]).fill({ color: impact.color, alpha: particleAlpha * 0.42 });
      }

      if (impact.life <= 0) {
        this.impacts.splice(i, 1);
      }
    }
  }

  public destroy(): void {
    for (const n of this.notifications) {
      this.app.stage.removeChild(n.text);
      n.text.destroy();
    }
    this.notifications = [];
    this.backgroundLayer.destroy();
    this.motionLayer.destroy();
    this.impactLayer.destroy();
  }

  private showNotification(message: string, color: number): void {
    const text = new Text({
      text: message,
      style: {
        fontFamily: 'Arial',
        fontSize: 24,
        fill: color,
        align: 'center',
        fontWeight: 'bold',
        stroke: { color: 0x000000, width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.position.set(400, 500); // ゲームエリア中央
    this.app.stage.addChild(text);
    this.notifications.push({ text, life: 100 });
  }

  private spawnImpact(x: number, y: number, color: number, radius: number): void {
    const sparks = Array.from({ length: 7 }).map((_, index) => ({
      angle: (Math.PI * 2 * index) / 7 + Math.random() * 0.35,
      speed: 0.8 + Math.random() * 1.9,
      size: 1.6 + Math.random() * 2.8,
      drift: -1 + Math.random() * 2,
    }));

    this.impacts.push({
      life: 16,
      maxLife: 16,
      x,
      y,
      color,
      radius,
      rippleStretch: 0.18 + Math.random() * 0.14,
      sparks,
    });
  }

  private drawBackground(): void {
    const width = this.app.screen.width;
    const height = this.app.screen.height;
    const t = this.elapsed * 0.001;

    this.backgroundLayer.clear();
    this.backgroundLayer.rect(0, 0, width, height).fill({ color: 0x03060c, alpha: 1 });
    this.backgroundLayer.rect(0, 0, width, height).fill({ color: 0x07111d, alpha: 0.22 });

    this.motionLayer.clear();

    for (let i = 0; i < 9; i++) {
      const x = ((i * 127 + t * 58) % (width + 160)) - 80;
      const beamWidth = 18 + (i % 3) * 10;
      this.motionLayer.rect(x, 0, beamWidth, height).fill({ color: i % 2 === 0 ? 0x18e4ff : 0xf15bff, alpha: 0.018 + (i % 3) * 0.006 });
    }

    for (let i = 0; i < 28; i++) {
      const px = (i * 43 + t * (24 + (i % 5) * 8)) % width;
      const py = (i * 61 + t * (12 + (i % 4) * 6)) % height;
      const size = i % 3 === 0 ? 3.2 : 2;
      const color = i % 2 === 0 ? 0x18e4ff : 0xffc72c;
      this.motionLayer.circle(px, py, size).fill({ color, alpha: 0.08 });
    }

    for (let i = 0; i < 7; i++) {
      const startX = ((i * 181) + t * 96) % (width + 220) - 110;
      const startY = (i * 79) % height;
      this.motionLayer.moveTo(startX, startY).lineTo(startX + 90, startY + 28).stroke({ color: 0x18e4ff, width: 1, alpha: 0.06 });
    }
  }
}
