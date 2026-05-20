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

  constructor(x: number, y: number, color: number, isPlayer: boolean, shape: string = 'rect', pixelData?: (number | string)[]) {
    this.x = x;
    this.y = y;
    this.isPlayer = isPlayer;
    this.graphics = new Graphics();
    this.setSkin(pixelData, color, shape);
  }

  public setSkin(pixelData?: (number | string)[], color?: number, shape: string = 'rect') {
    this.graphics.clear();
    
    if (pixelData && pixelData.length === 256) {
      // Render pixel art (16x16)
      const cellSize = this.width / 16;
      const offset = -this.width / 2;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const colorVal = pixelData[y * 16 + x];
          if (colorVal !== -1) { // -1 means transparent
            const parsedColor = typeof colorVal === 'string' ? parseInt(colorVal.replace('#', '0x'), 16) : colorVal;
            this.graphics.rect(offset + x * cellSize, offset + y * cellSize, cellSize, cellSize).fill(parsedColor);
          }
        }
      }
    } else {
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
      if (color !== undefined) {
        this.graphics.fill(color);
      }
    }
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
  }

  public update(delta: number) {
    this.x += this.vx * delta;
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
  public targetShip: Ship | null = null;
  public t: number = 0;
  public frameCount: number = 0;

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
    this.t += delta * 0.01;
    this.frameCount += delta;

    if (this.interpreter) {
      try {
        // Prepare context with shorthand functions
        const context = {
          ...this,
          setVelocity: (vx: number, vy: number) => this.setVelocity(vx, vy),
          getEnemyX: () => this.getEnemyX(),
          getEnemyY: () => this.getEnemyY(),
          getX: () => this.x,
          getY: () => this.y,
          getTime: () => this.frameCount,
          getDamage: () => this.damage,
          setDamage: (d: number) => { this.damage = d; },
          sin: Math.sin,
          cos: Math.cos,
          abs: Math.abs,
          tan: Math.tan,
          atan2: Math.atan2,
          sqrt: Math.sqrt,
          min: Math.min,
          max: Math.max,
          random: Math.random,
        };
        this.interpreter(context);
      } catch (e) {
        console.error("Bullet script error:", e);
        this.interpreter = null;
      }
    } else {
      this.vy = this.isPlayerOwned ? -5 : 5;
    }

    this.x += this.vx * delta;
    this.y += this.vy * delta;
    this.updateGraphics();
  }

  // DSL API Methods
  public setVelocity(vx: number, vy: number) {
    // Balance Adjustment: Cap velocity
    const maxSpeed = 15;
    const speed = Math.sqrt(vx * vx + vy * vy);
    if (speed > maxSpeed) {
      const factor = maxSpeed / speed;
      this.vx = vx * factor;
      this.vy = vy * factor;
    } else {
      this.vx = vx;
      this.vy = vy;
    }
  }

  public getEnemyX(): number {
    return this.targetShip ? this.targetShip.x : 0;
  }

  public getEnemyY(): number {
    return this.targetShip ? this.targetShip.y : 0;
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

export class Resource implements Entity {
  public x: number;
  public y: number;
  public width = 20;
  public height = 20;
  public vy: number;
  public graphics: Graphics;
  public isPlayerTarget: boolean;

  constructor(x: number, y: number, vy: number, isPlayerTarget: boolean) {
    this.x = x;
    this.y = y;
    this.vy = vy;
    this.isPlayerTarget = isPlayerTarget;
    this.graphics = new Graphics();
    this.graphics.star(0, 0, 5, 10, 5); // Star shape for resource
    this.graphics.fill(0xeab308); // Yellow
    this.updateGraphics();
  }

  public updateGraphics() {
    this.graphics.position.set(this.x, this.y);
    this.graphics.rotation += 0.1; // Rotate while moving
  }

  public update(delta: number) {
    this.y += this.vy * delta;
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
