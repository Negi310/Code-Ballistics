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
  public hp: number = 100;
  public graphics: Graphics;
  public isPlayer: boolean;
  public vx: number = 0;
  public friction: number = 0.92;
  public acceleration: number = 2.0;
  public speed: number = 5.0;

  constructor(x: number, y: number, color: number, isPlayer: boolean, shape: string = 'rect') {
    this.x = x;
    this.y = y;
    this.isPlayer = isPlayer;
    this.graphics = new Graphics();
    
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    
    if (shape === 'triangle') {
      this.graphics.moveTo(0, -halfH);
      this.graphics.lineTo(halfW, halfH);
      this.graphics.lineTo(-halfW, halfH);
      this.graphics.closePath();
    } else if (shape === 'diamond') {
      this.graphics.moveTo(0, -halfH);
      this.graphics.lineTo(halfW, 0);
      this.graphics.lineTo(0, halfH);
      this.graphics.lineTo(-halfW, 0);
      this.graphics.closePath();
    } else if (shape === 'hexagon') {
      const r = halfW;
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const px = r * Math.cos(angle);
        const py = r * Math.sin(angle);
        if (i === 0) this.graphics.moveTo(px, py);
        else this.graphics.lineTo(px, py);
      }
      this.graphics.closePath();
    } else {
      this.graphics.rect(-halfW, -halfH, this.width, this.height);
    }
    
    this.graphics.fill(color);
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
  }

  public update(delta: number) {
    this.x += this.vx * delta;
    // Removed friction for constant speed movement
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
export class Particle implements Entity {
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public graphics: Graphics;
  private vx: number;
  private vy: number;
  private life: number;
  private maxLife: number;

  constructor(x: number, y: number, color: number, vx: number, vy: number, size: number, life: number) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.width = size;
    this.height = size;
    this.graphics = new Graphics();
    this.graphics.circle(0, 0, size / 2);
    this.graphics.fill(color);
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
    this.graphics.alpha = this.life / this.maxLife;
    this.graphics.scale.set(this.life / this.maxLife);
  }

  public update(delta: number) {
    this.x += this.vx * delta;
    this.y += this.vy * delta;
    this.life -= delta;
    this.updateGraphics();
  }

  public get isDead() {
    return this.life <= 0;
  }
}
