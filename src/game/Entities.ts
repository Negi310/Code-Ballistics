import { Graphics } from 'pixi.js';

export interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  graphics: Graphics;
  update(delta: number): void;
}

export class Ship implements Entity {
  public x: number;
  public y: number;
  public width = 40;
  public height = 40;
  public graphics: Graphics;
  public hp: number = 100;
  public speed: number = 5;
  public isPlayer: boolean;

  constructor(x: number, y: number, color: number, isPlayer: boolean) {
    this.x = x;
    this.y = y;
    this.isPlayer = isPlayer;
    this.graphics = new Graphics();
    this.graphics.rect(-this.width / 2, -this.height / 2, this.width, this.height);
    this.graphics.fill(color);
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
  }

  public update(_delta: number) {
    // Basic logic
  }
}

export class Bullet implements Entity {
  public x: number;
  public y: number;
  public width = 10;
  public height = 10;
  public graphics: Graphics;
  public vx: number = 0;
  public vy: number = 0;
  public damage: number = 10;
  public interpreter: ((context: any) => void) | null = null;
  public isPlayerOwned: boolean;
  public t: number = 0;

  constructor(x: number, y: number, isPlayerOwned: boolean) {
    this.x = x;
    this.y = y;
    this.isPlayerOwned = isPlayerOwned;
    this.graphics = new Graphics();
    this.graphics.circle(0, 0, this.width / 2);
    this.graphics.fill(isPlayerOwned ? 0x60a5fa : 0xf43f5e);
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
  }

  public update(delta: number) {
    this.t += delta * 0.01; // Internal time for use in user scripts (e.g., Math.sin(t))

    // If interpreter exists, call it with `this` context
    if (this.interpreter) {
      try {
        this.interpreter(this);
      } catch (e) {
        console.error("Bullet script error:", e);
        this.interpreter = null; // Disable script on error
      }
    } else {
      // Default movement if no script
      this.vy = this.isPlayerOwned ? -5 : 5;
    }

    this.x += this.vx * delta;
    this.y += this.vy * delta;
    this.updateGraphics();
  }
}

export class ResourceBox implements Entity {
  public x: number;
  public y: number;
  public width = 60;
  public height = 30;
  public hp: number = 50;
  public vx: number;
  public graphics: Graphics;

  constructor(x: number, y: number, vx: number) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.graphics = new Graphics();
    this.graphics.rect(-this.width / 2, -this.height / 2, this.width, this.height);
    this.graphics.fill(0xeab308); // Yellow
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
  }

  public update(delta: number) {
    this.x += this.vx * delta;
    this.updateGraphics();
  }
}
