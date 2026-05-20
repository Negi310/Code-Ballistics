import { Application, Ticker, Text } from 'pixi.js';
import { Ship, Bullet, ResourceBox, Particle, Resource } from './Entities';
import { CodeEngine } from './CodeEngine';

export class GameManager {
  private app: Application;
  private container: HTMLElement;
  private isRunning: boolean = false;
  
  public playerCodes: string[] = ['', '', ''];
  public playerCosts: number[] = [0, 0, 0];
  public selectedSlot: number = 0;
  public unlockedSlots: number = 1;
  public enemyUnlockedSlots: number = 1;
  public playerCharge: number = 0;
  private isPreview: boolean = false;
  private compiledPlayerFns: (((context: any) => void) | null)[] = [null, null, null];
  
  private playerShip!: Ship;
  private enemyShip!: Ship;
  private bullets: Bullet[] = [];
  private boxes: ResourceBox[] = [];
  private particles: Particle[] = [];
  private resources: Resource[] = [];

  private gameWidth = 800;
  private gameHeight = 1000;
  private compressionFactor = 0; // 0 to 1, increases over time
  private destroyed = false;
  private keys: Record<string, boolean> = {};
  private notifications: { text: Text; life: number }[] = [];
  private onStateUpdate?: (state: any) => void;
  private onGameOver?: (winner: 'player' | 'enemy') => void;
  private enemyFireTimer = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.app = new Application();
  }

  public room?: string;
  public opponentCode?: string;

  public async init(config?: { 
    playerColor?: number; 
    playerShape?: string; 
    playerPixelData?: number[];
    room?: string; 
    opponentData?: any;
    isPreview?: boolean;
    onStateUpdate?: (state: any) => void;
    onGameOver?: (winner: 'player' | 'enemy') => void;
  }) {
    this.isPreview = config?.isPreview || false;
    this.onStateUpdate = config?.onStateUpdate;
    this.onGameOver = config?.onGameOver;
    await this.app.init({
      width: this.gameWidth,
      height: this.gameHeight,
      backgroundColor: 0x0a0a0a,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    if (this.destroyed) return;

    this.container.appendChild(this.app.canvas);

    const pColor = config?.playerColor ?? 0x10b981;
    const pShape = config?.playerShape ?? 'rect';
    this.playerShip = new Ship(this.gameWidth / 2, this.gameHeight - 100, pColor, true, pShape, config?.playerPixelData);

    this.enemyShip = new Ship(this.gameWidth / 2, 100, 0xf43f5e, false, 'rect');
    
    if (config?.room) {
      this.room = config.room;
      this.opponentCode = config.opponentData?.bulletCode || '';
      // Require socket here locally to avoid circular dependency early on
      import('../network/socket').then(({ socket }) => {
        socket.on('game_event', this.handleGameEvent.bind(this));
      });
    }

    this.app.stage.addChild(this.playerShip.graphics);
    this.app.stage.addChild(this.enemyShip.graphics);

    this.spawnBox();

    this.app.ticker.add((ticker: Ticker) => this.update(ticker));
    
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleGameEvent(data: any) {
    if (!this.isRunning) return;
    if (data.type === 'player_move') {
      // The opponent's x is mirrored or direct. Since it's symmetric, 
      // let's just mirror the X coordinate so they appear on the opposite side correctly.
      this.enemyShip.x = this.gameWidth - data.x;
    } else if (data.type === 'player_fire') {
      this.fireEnemyBullet();
    }
  }

  private fireEnemyBullet() {
    const bullet = new Bullet(this.enemyShip.x, this.enemyShip.y + 30, false);
    bullet.targetShip = this.playerShip;
    
    if (this.opponentCode) {
      const result = CodeEngine.parseAndCompile(this.opponentCode);
      if (result.success && result.compiledFn) {
        bullet.interpreter = result.compiledFn;
        // Invert Y direction for enemy bullet
        const wrapper = (context: any) => {
          result.compiledFn!(context);
          // Optional: invert vy if the script assumes firing 'up' (-y)
          // Since the player script writes vy = -5, we invert it so it goes down (+y)
          context.vy = Math.abs(context.vy); 
        };
        bullet.interpreter = wrapper;
      }
    } else {
      bullet.vx = 0;
      bullet.vy = 5;
    }
    
    this.bullets.push(bullet);
    this.app.stage.addChild(bullet.graphics);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.isRunning) return;
    this.keys[e.key] = true;

    if (e.key === ' ') this.fireBullet();
    
    // Direct fire keys (Slot 1, 2, 3)
    if (e.key === 'j' || e.key === 'J' || e.key === 'q' || e.key === 'Q') this.fireBullet(0);
    if (e.key === 'k' || e.key === 'K' || e.key === 'w' || e.key === 'W') this.fireBullet(1);
    if (e.key === 'l' || e.key === 'L' || e.key === 'e' || e.key === 'E') this.fireBullet(2);

    if (e.key === '1' && this.unlockedSlots >= 1) this.selectedSlot = 0;
    if (e.key === '2' && this.unlockedSlots >= 2) this.selectedSlot = 1;
    if (e.key === '3' && this.unlockedSlots >= 3) this.selectedSlot = 2;

    // Movement flip
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.playerShip.vx = -this.playerShip.speed;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.playerShip.vx = this.playerShip.speed;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.key] = false;
  };

  private spawnBox() {
    const box = new ResourceBox(0, this.gameHeight / 2, 2);
    this.boxes.push(box);
    this.app.stage.addChild(box.graphics);
  }

  private spawnExplosion(x: number, y: number, color: number, count: number = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const life = Math.random() * 20 + 20;
      const p = new Particle(x, y, color, vx, vy, Math.random() * 6 + 2, life);
      this.particles.push(p);
      this.app.stage.addChild(p.graphics);
    }
  }

  private showNotification(message: string, color: number = 0xffffff) {
    const text = new Text({
      text: message,
      style: {
        fontFamily: 'Arial',
        fontSize: 24,
        fill: color,
        align: 'center',
        fontWeight: 'bold',
        stroke: { color: 0x000000, width: 4 },
      }
    });
    text.anchor.set(0.5);
    text.position.set(this.gameWidth / 2, this.gameHeight / 2);
    this.app.stage.addChild(text);
    this.notifications.push({ text, life: 100 });
  }

  public start(codes: string[]) {
    this.playerCodes = codes;
    
    codes.forEach((code, i) => {
      if (!code) {
        this.compiledPlayerFns[i] = null;
        this.playerCosts[i] = 0;
        return;
      }
      const result = CodeEngine.parseAndCompile(code);
      if (result.success) {
        this.compiledPlayerFns[i] = result.compiledFn || null;
        this.playerCosts[i] = result.tokenCount;
      } else {
        console.warn(`Slot ${i} compilation failed:`, result.error);
        this.compiledPlayerFns[i] = null;
        this.playerCosts[i] = 0;
      }
    });

    this.isRunning = true;
  }

  public pause() {
    this.isRunning = false;
  }

  public fireBullet(slotOverride?: number) {
    const slot = slotOverride !== undefined ? slotOverride : this.selectedSlot;
    
    // Check if slot is unlocked
    if (slot >= this.unlockedSlots) return;

    // Basic charge simulation
    if (this.playerCharge > 0) return; // Already charging or cooling down
    
    // Charge calculation logic: base frames + token cost
    const cost = this.playerCosts[slot];
    this.playerCharge = 30 + (cost * 2);

    const bullet = new Bullet(this.playerShip.x, this.playerShip.y - 30, true);
    bullet.targetShip = this.enemyShip;
    
    const fn = this.compiledPlayerFns[slot];
    if (fn) {
      bullet.interpreter = fn;
    } else {
      // Default velocity (straight up) if no code
      bullet.vx = 0;
      bullet.vy = -5;
    }
    
    this.bullets.push(bullet);
    this.app.stage.addChild(bullet.graphics);

    // Muzzle flash
    this.spawnExplosion(this.playerShip.x, this.playerShip.y - 20, 0x00e5ff, 5);

    // Synchronize over network
    if (this.room) {
      import('../network/socket').then(({ socket }) => {
        socket.emit('game_event', { room: this.room, type: 'player_fire' });
      });
    }
  }

  private checkCollision(r1: any, r2: any) {
    const dx = r1.x - r2.x;
    const dy = r1.y - r2.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    return dist < (r1.width/2 + r2.width/2); // crude circle collision
  }

  private update(ticker: Ticker) {
    if (!this.isRunning) return;

    const delta = ticker.deltaTime;
    
    // Space compression
    if (!this.isPreview) {
      this.compressionFactor = Math.min(0.4, this.compressionFactor + 0.0001 * delta);
      this.playerShip.y = this.gameHeight - 100 - (this.gameHeight * this.compressionFactor);
      this.enemyShip.y = 100 + (this.gameHeight * this.compressionFactor);
    }

    if (this.playerCharge > 0) {
      this.playerCharge -= delta;
    }

    // Player Movement (Persistent Constant Speed)
    // vx is handled in handleKeyDown to persist direction until reversed

    if (this.playerShip.vx !== 0 && this.room) {
      import('../network/socket').then(({ socket }) => {
        socket.emit('game_event', { room: this.room, type: 'player_move', x: this.playerShip.x });
      });
    }

    // Topology combination (wrapping)
    [this.playerShip, this.enemyShip, ...this.bullets, ...this.boxes, ...this.particles, ...this.resources].forEach(entity => {
      if (entity instanceof Resource) return; // Resource doesn't wrap horizontally usually
      if (entity.x < 0) entity.x = this.gameWidth;
      if (entity.x > this.gameWidth) entity.x = 0;
      entity.update(delta);
    });

    // Update resources explicitly to handle vertical movement
    this.resources.forEach(r => r.update(delta));

    // Update notifications
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.life -= delta;
      n.text.alpha = Math.min(1, n.life / 20);
      n.text.y -= 0.5 * delta;
      if (n.life <= 0) {
        this.app.stage.removeChild(n.text);
        this.notifications.splice(i, 1);
      }
    }

    // Cleanup dead particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      if (this.particles[i].isDead) {
        this.app.stage.removeChild(this.particles[i].graphics);
        this.particles.splice(i, 1);
      }
    }

    // Dummy Enemy AI (Only if offline)
    if (!this.room) {
      // Move at constant speed and reverse at edges
      if (this.enemyShip.vx === 0) this.enemyShip.vx = this.enemyShip.speed;
      if (this.enemyShip.x <= 100) this.enemyShip.vx = this.enemyShip.speed;
      if (this.enemyShip.x >= this.gameWidth - 100) this.enemyShip.vx = -this.enemyShip.speed;
      
      this.enemyFireTimer += delta;
      if (this.enemyFireTimer > 120 / this.enemyUnlockedSlots) { // Fire more often with more slots
        this.fireEnemyBullet();
        this.enemyFireTimer = 0;
      }
    }

    // Collisions
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      let bulletDestroyed = false;

      // Hit Enemy
      if (b.isPlayerOwned && this.checkCollision(b, this.enemyShip)) {
        this.enemyShip.hp = 0; // 1-Hit KO
        this.spawnExplosion(b.x, b.y, 0xf43f5e, 8);
        bulletDestroyed = true;
      }

      // Hit Player
      if (!b.isPlayerOwned && this.checkCollision(b, this.playerShip)) {
        this.playerShip.hp = 0; // 1-Hit KO
        this.spawnExplosion(b.x, b.y, 0x10b981, 8); // Green explosion for player
        bulletDestroyed = true;
      }

      // Hit Box
      for (let j = this.boxes.length - 1; j >= 0; j--) {
        const box = this.boxes[j];
        if (this.checkCollision(b, box)) {
          box.hp -= b.damage;
          this.spawnExplosion(b.x, b.y, 0xeab308, 5);
          bulletDestroyed = true;
          if (box.hp <= 0) {
            // Spawn resource moving towards the player who destroyed it
            const vy = b.isPlayerOwned ? 4 : -4;
            const res = new Resource(box.x, box.y, vy, b.isPlayerOwned);
            this.resources.push(res);
            this.app.stage.addChild(res.graphics);

            this.spawnExplosion(box.x, box.y, 0xeab308, 15);
            this.app.stage.removeChild(box.graphics);
            this.boxes.splice(j, 1);
            this.spawnBox(); // spawn another
          }
          break;
        }
      }

      // Cleanup OOB (top/bottom)
      if (b.y < 0 || b.y > this.gameHeight) {
        bulletDestroyed = true;
      }

      if (bulletDestroyed) {
        this.app.stage.removeChild(b.graphics);
        this.bullets.splice(i, 1);
      }
    }

    // Resource Collection
    for (let i = this.resources.length - 1; i >= 0; i--) {
      const res = this.resources[i];
      const target = res.isPlayerTarget ? this.playerShip : this.enemyShip;
      
      if (this.checkCollision(res, target)) {
        if (res.isPlayerTarget) {
          if (this.unlockedSlots < 3) {
            this.unlockedSlots++;
            this.showNotification(`SLOT ${this.unlockedSlots} UNLOCKED!`, 0x00e5ff);
          }
        } else {
          if (this.enemyUnlockedSlots < 3) {
            this.enemyUnlockedSlots++;
            this.showNotification(`ENEMY SLOT ${this.enemyUnlockedSlots} UNLOCKED!`, 0xf43f5e);
          }
        }
        // Spawn collection effect
        this.spawnExplosion(res.x, res.y, 0xeab308, 5);
        this.app.stage.removeChild(res.graphics);
        this.resources.splice(i, 1);
      } else if (res.y < 0 || res.y > this.gameHeight) {
        // Cleanup if missed
        this.app.stage.removeChild(res.graphics);
        this.resources.splice(i, 1);
      }
    }

    this.playerShip.updateGraphics();
    this.enemyShip.updateGraphics();

    // Check Win/Loss
    if (this.isPreview) {
      if (this.enemyShip.hp <= 0) this.enemyShip.hp = 100;
      if (this.playerShip.hp <= 0) this.playerShip.hp = 100;
    } else {
      if (this.enemyShip.hp <= 0) {
        this.isRunning = false;
        this.onGameOver?.('player');
      } else if (this.playerShip.hp <= 0) {
        this.isRunning = false;
        this.onGameOver?.('enemy');
      }
    }

    // Update UI callback
    this.onStateUpdate?.({
      playerHp: this.playerShip.hp,
      enemyHp: this.enemyShip.hp,
      playerCharge: this.playerCharge,
      playerCost: this.playerCosts[this.selectedSlot],
      selectedSlot: this.selectedSlot,
      unlockedSlots: this.unlockedSlots,
      compression: this.compressionFactor
    });
  }

  public updatePlayerSkin(pixelData: number[], color?: number, shape?: string) {
    if (this.playerShip) {
      this.playerShip.setSkin(pixelData, color, shape || 'rect');
    }
  }

  public setCompression(val: number) {
    this.compressionFactor = Math.max(0, Math.min(0.4, val));
    if (this.playerShip && this.enemyShip) {
      this.playerShip.y = this.gameHeight - 100 - (this.gameHeight * this.compressionFactor);
      this.enemyShip.y = 100 + (this.gameHeight * this.compressionFactor);
    }
  }

  public destroy() {
    this.destroyed = true;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.resources.forEach(r => this.app.stage.removeChild(r.graphics));
    this.app.destroy(true, { children: true });
  }
}
