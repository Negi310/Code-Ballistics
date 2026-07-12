import { Graphics, Text, type Application } from 'pixi.js';
import type { EventBus } from '../core/EventBus';
import type { EntityManager } from '../core/EntityManager';
import type { GameState } from '../core/GameState';

interface NotificationEntry {
  text: Text;
  life: number;
  followShip?: 'player' | 'enemy';
  baseOffsetY: number;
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
      this.showNotification(msg, color, payload.isPlayer ? 'player' : 'enemy');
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
  public update(deltaMs: number, state: GameState): void {
    this.elapsed += deltaMs;
    this.drawBackground();
    const deltaFrames = deltaMs / (1000 / 60);
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.life -= deltaFrames;
      n.text.alpha = Math.min(1, n.life / 20);
      if (n.followShip) {
        const ship = n.followShip === 'player' ? state.playerShip : state.enemyShip;
        const hoverOffset = (100 - n.life) * 0.34;
        n.text.x = ship.x;
        n.text.y = ship.y - ship.height * 0.95 - n.baseOffsetY - hoverOffset;
      } else {
        n.text.y -= 0.5 * deltaFrames;
      }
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

  private showNotification(message: string, color: number, followShip?: 'player' | 'enemy'): void {
    const text = new Text({
      text: message,
      style: {
        fontFamily: 'Share Tech Mono',
        fontSize: 22,
        fill: color,
        align: 'center',
        fontWeight: 'bold',
        letterSpacing: 2,
        stroke: { color: 0x02060a, width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.position.set(400, 500); // ゲームエリア中央
    this.app.stage.addChild(text);
    this.notifications.push({
      text,
      life: 100,
      followShip,
      baseOffsetY: followShip === 'player' ? 28 : 22,
    });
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
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const drawDiffuseGlow = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: number,
      alpha: number,
      layers = 6,
    ): void => {
      const maxSpread = Math.min(width, height) * 0.038;
      for (let i = 0; i < layers; i++) {
        const progress = i / Math.max(1, layers - 1);
        const spread = progress * maxSpread;
        const layerAlpha = alpha * (1 - progress) * (1 - progress) * 0.9;
        const radius = spread + Math.min(w, h) * 0.18;
        this.backgroundLayer.roundRect(
          x - spread,
          y - spread,
          w + spread * 2,
          h + spread * 2,
          radius,
        ).fill({
          color,
          alpha: layerAlpha,
        });
      }
    };

    this.backgroundLayer.clear();
    this.backgroundLayer.rect(0, 0, width, height).fill({ color: 0x091521, alpha: 1 });
    this.backgroundLayer.rect(0, 0, width, height).fill({ color: 0x14324b, alpha: 0.28 });
    drawDiffuseGlow(width * 0.24, height * 0.24, width * 0.52, height * 0.52, 0x18364f, 0.028, 7);
    drawDiffuseGlow(width * 0.3, height * 0.3, width * 0.4, height * 0.4, 0x214663, 0.02, 6);

    const accentBlocks = [
      { x: width * 0.24, y: height * 0.28, w: width * 0.08, h: height * 0.18, color: 0x18e4ff, alpha: 0.045 },
      { x: width * 0.68, y: height * 0.26, w: width * 0.08, h: height * 0.16, color: 0xf15bff, alpha: 0.04 },
      { x: width * 0.42, y: height * 0.42, w: width * 0.16, h: height * 0.08, color: 0xffc72c, alpha: 0.028 },
      { x: width * 0.3, y: height * 0.58, w: width * 0.12, h: height * 0.12, color: 0x18e4ff, alpha: 0.03 },
      { x: width * 0.6, y: height * 0.56, w: width * 0.1, h: height * 0.12, color: 0xf15bff, alpha: 0.026 },
    ];

    for (const block of accentBlocks) {
      drawDiffuseGlow(block.x, block.y, block.w, block.h, block.color, block.alpha * 0.42, 6);
    }

    const laneWidth = width * 0.17;
    const laneHeight = height * 0.11;
    const topLaneY = height * 0.12;
    const bottomLaneY = height * 0.77;

    drawDiffuseGlow(centerX - laneWidth / 2, topLaneY, laneWidth, laneHeight, 0x210f2d, 0.055, 7);
    drawDiffuseGlow(centerX - laneWidth / 2, bottomLaneY, laneWidth, laneHeight, 0x082331, 0.058, 7);
    this.backgroundLayer.rect(centerX - 1, topLaneY - height * 0.025, 2, laneHeight + height * 0.05).fill({
      color: 0xf15bff,
      alpha: 0.025,
    });
    this.backgroundLayer.rect(centerX - 1, bottomLaneY - height * 0.025, 2, laneHeight + height * 0.05).fill({
      color: 0x18e4ff,
      alpha: 0.025,
    });

    for (let i = 0; i < 10; i++) {
      const segmentY = height * (0.19 + i * 0.1);
      const segmentWidth = width * (0.08 + (i % 3) * 0.05);
      this.backgroundLayer.rect(centerX - segmentWidth / 2, segmentY, segmentWidth, 3).fill({
        color: i % 2 === 0 ? 0x18e4ff : 0xffc72c,
        alpha: 0.018,
      });
      this.backgroundLayer.rect(centerX - segmentWidth * 0.32, segmentY + 1, segmentWidth * 0.64, 1).fill({
        color: 0xf8fafc,
        alpha: 0.014,
      });
    }

    for (let i = 0; i < 8; i++) {
      const panelX = width * 0.24 + i * (width * 0.065);
      drawDiffuseGlow(
        panelX,
        height * 0.34,
        width * 0.028,
        height * 0.22,
        i % 2 === 0 ? 0x18e4ff : 0x234766,
        i % 2 === 0 ? 0.012 : 0.016,
        5,
      );
    }

    this.motionLayer.clear();

    for (let i = 0; i < 11; i++) {
      const x = ((i * 127 + t * 58) % (width + 160)) - 80;
      const beamWidth = 18 + (i % 3) * 10;
      this.motionLayer.rect(x, 0, beamWidth, height).fill({ color: i % 2 === 0 ? 0x18e4ff : 0xf15bff, alpha: 0.028 + (i % 3) * 0.008 });
    }

    for (let i = 0; i < 52; i++) {
      const px = (i * 43 + t * (24 + (i % 5) * 8)) % width;
      const py = (i * 61 + t * (12 + (i % 4) * 6)) % height;
      const size = i % 3 === 0 ? 3.4 : i % 3 === 1 ? 2.4 : 1.8;
      const color = i % 2 === 0 ? 0x18e4ff : 0xffc72c;
      this.motionLayer.circle(px, py, size).fill({ color, alpha: i % 3 === 0 ? 0.16 : 0.11 });
      this.motionLayer.circle(px, py, Math.max(0.7, size * 0.36)).fill({ color: 0xf8fafc, alpha: 0.09 });
    }

    for (let i = 0; i < 12; i++) {
      const startX = ((i * 181) + t * 96) % (width + 220) - 110;
      const startY = (i * 79) % height;
      this.motionLayer.moveTo(startX, startY).lineTo(startX + 90, startY + 28).stroke({ color: i % 3 === 0 ? 0xffc72c : 0x18e4ff, width: 1, alpha: 0.09 });
    }

    for (let i = 0; i < 9; i++) {
      const rowY = height * (0.08 + i * 0.105);
      this.motionLayer.moveTo(width * 0.05, rowY).lineTo(width * 0.95, rowY).stroke({
        color: i % 2 === 0 ? 0x18e4ff : 0xffc72c,
        width: i === 3 || i === 5 ? 1.1 : 1,
        alpha: i === 3 || i === 5 ? 0.07 : 0.038,
      });
    }

    for (let i = 0; i < 8; i++) {
      const colX = width * (0.08 + i * 0.12);
      this.motionLayer.moveTo(colX, height * 0.05).lineTo(colX, height * 0.95).stroke({
        color: i % 2 === 0 ? 0x18e4ff : 0xf15bff,
        width: 1,
        alpha: 0.024,
      });
    }

    this.motionLayer.roundRect(width * 0.08, height * 0.08, width * 0.84, height * 0.84, 0).stroke({
      color: 0x18e4ff,
      width: 1,
      alpha: 0.045,
    });
    this.motionLayer.roundRect(width * 0.14, height * 0.14, width * 0.72, height * 0.72, 0).stroke({
      color: 0xffc72c,
      width: 1,
      alpha: 0.026,
    });
    this.motionLayer.moveTo(centerX, height * 0.05).lineTo(centerX, height * 0.95).stroke({
      color: 0xf15bff,
      width: 1,
      alpha: 0.032,
    });
    this.motionLayer.ellipse(centerX, centerY, width * 0.18, height * 0.22).stroke({
      color: 0x18e4ff,
      width: 1,
      alpha: 0.07,
    });
    this.motionLayer.ellipse(centerX, centerY, width * 0.09, height * 0.12).stroke({
      color: 0xffc72c,
      width: 1,
      alpha: 0.06,
    });
    this.motionLayer.ellipse(centerX, centerY, width * 0.03, height * 0.045).stroke({
      color: 0xf8fafc,
      width: 1,
      alpha: 0.05,
    });
    this.motionLayer.rect(width * 0.05, height * 0.5 - 1, width * 0.9, 2).fill({
      color: 0x18e4ff,
      alpha: 0.024,
    });
    this.motionLayer.rect(width * 0.5 - 1, height * 0.05, 2, height * 0.9).fill({
      color: 0xf15bff,
      alpha: 0.016,
    });

    this.motionLayer.moveTo(centerX - laneWidth * 0.42, topLaneY + laneHeight)
      .lineTo(centerX + laneWidth * 0.42, topLaneY + laneHeight)
      .stroke({ color: 0xf15bff, width: 1, alpha: 0.075 });
    this.motionLayer.moveTo(centerX - laneWidth * 0.42, bottomLaneY)
      .lineTo(centerX + laneWidth * 0.42, bottomLaneY)
      .stroke({ color: 0x18e4ff, width: 1, alpha: 0.075 });
    this.motionLayer.moveTo(centerX - laneWidth * 0.32, topLaneY + laneHeight * 0.5)
      .lineTo(centerX + laneWidth * 0.32, topLaneY + laneHeight * 0.5)
      .stroke({ color: 0xf8fafc, width: 1, alpha: 0.038 });
    this.motionLayer.moveTo(centerX - laneWidth * 0.32, bottomLaneY + laneHeight * 0.5)
      .lineTo(centerX + laneWidth * 0.32, bottomLaneY + laneHeight * 0.5)
      .stroke({ color: 0xf8fafc, width: 1, alpha: 0.038 });

    for (let i = 0; i < 16; i++) {
      const markerX = width * 0.06 + i * (width * 0.056);
      this.motionLayer.rect(markerX, height * 0.08, 1, height * 0.84).fill({
        color: 0x18e4ff,
        alpha: 0.018,
      });
    }

    for (let i = 0; i < 6; i++) {
      const sweepY = ((t * (34 + i * 9)) + i * 148) % (height + 120) - 60;
      this.motionLayer.rect(width * 0.04, sweepY, width * 0.92, 16 + i * 2).fill({
        color: i % 2 === 0 ? 0x18e4ff : 0xffc72c,
        alpha: 0.014 + i * 0.003,
      });
    }
  }
}
