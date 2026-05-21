import { Text, type Application } from 'pixi.js';
import type { EventBus } from '../core/EventBus';
import type { EntityManager } from '../core/EntityManager';

interface NotificationEntry {
  text: Text;
  life: number;
}

export class EffectRenderer {
  private notifications: NotificationEntry[] = [];
  private app: Application;

  constructor(
    app: Application,
    eventBus: EventBus,
    _entityManager: EntityManager,
  ) {
    this.app = app;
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
  }

  /** 毎フレーム呼ぶ。通知テキストのフェードアウトと移動を処理。 */
  public update(deltaMs: number): void {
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
  }

  public destroy(): void {
    for (const n of this.notifications) {
      this.app.stage.removeChild(n.text);
      n.text.destroy();
    }
    this.notifications = [];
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
}
