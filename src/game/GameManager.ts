import { Application, Ticker, Text, TextStyle } from 'pixi.js';
import { Ship, Bullet, ResourceBox } from './Entities';
import { CodeEngine } from './CodeEngine';

export class GameManager {
  private app: Application;
  private container: HTMLElement;
  private isRunning: boolean = false;
  
  public playerCode: string = '';
  public playerCost: number = 0;
  public playerCharge: number = 0;
  private compiledPlayerFn: ((context: any) => void) | null = null;
  
  private playerShip!: Ship;
  private enemyShip!: Ship;
  private bullets: Bullet[] = [];
  private boxes: ResourceBox[] = [];

  private gameWidth = 800;
  private gameHeight = 1000;
  private compressionFactor = 0; // 0 to 1, increases over time

  private uiText!: Text;
  private destroyed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.app = new Application();
  }

  public room?: string;
  public opponentCode?: string;

  public async init(config?: { playerColor?: number; playerShape?: string; room?: string; opponentData?: any }) {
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
    this.playerShip = new Ship(this.gameWidth / 2, this.gameHeight - 100, pColor, true, pShape);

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

    const style = new TextStyle({
      fontFamily: 'Courier New',
      fontSize: 24,
      fill: 0xffffff,
    });
    this.uiText = new Text({ text: 'Ready', style });
    this.uiText.position.set(10, 10);
    this.app.stage.addChild(this.uiText);

    this.spawnBox();

    this.app.ticker.add((ticker: Ticker) => this.update(ticker));
    
    window.addEventListener('keydown', this.handleKeyDown);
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
    const moveSpeed = this.playerCharge > 0 ? 10 : 30;
    
    let moved = false;
    if (e.key === 'ArrowLeft') { this.playerShip.x -= moveSpeed; moved = true; }
    if (e.key === 'ArrowRight') { this.playerShip.x += moveSpeed; moved = true; }
    
    if (moved && this.room) {
      import('../network/socket').then(({ socket }) => {
        socket.emit('game_event', { room: this.room, type: 'player_move', x: this.playerShip.x });
      });
    }

    if (e.key === ' ') this.fireBullet();
  };

  private spawnBox() {
    const box = new ResourceBox(0, this.gameHeight / 2, 2);
    this.boxes.push(box);
    this.app.stage.addChild(box.graphics);
  }

  public start(code: string) {
    this.playerCode = code;
    
    // Parse and compile code
    const result = CodeEngine.parseAndCompile(code);
    if (!result.success) {
      console.error("Code compilation failed:", result.error);
      this.uiText.text = `Syntax Error:\n${result.error}`;
      return; // Do not start if compilation fails
    }

    this.compiledPlayerFn = result.compiledFn || null;
    
    // Cost based on AST token count
    this.playerCost = result.tokenCount;
    this.isRunning = true;
  }

  public pause() {
    this.isRunning = false;
  }

  private fireBullet() {
    // Basic charge simulation
    if (this.playerCharge > 0) return; // Already charging or cooling down
    
    // Charge calculation logic: base frames + token cost
    this.playerCharge = 30 + (this.playerCost * 2);

    const bullet = new Bullet(this.playerShip.x, this.playerShip.y - 30, true);
    
    if (this.compiledPlayerFn) {
      bullet.interpreter = this.compiledPlayerFn;
    } else {
      // Default velocity (straight up) if no code
      bullet.vx = 0;
      bullet.vy = -5;
    }
    
    this.bullets.push(bullet);
    this.app.stage.addChild(bullet.graphics);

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
    this.compressionFactor = Math.min(0.4, this.compressionFactor + 0.0001 * delta);
    this.playerShip.y = this.gameHeight - 100 - (this.gameHeight * this.compressionFactor);
    this.enemyShip.y = 100 + (this.gameHeight * this.compressionFactor);

    if (this.playerCharge > 0) {
      this.playerCharge -= delta;
    }

    // Topology combination (wrapping)
    [this.playerShip, this.enemyShip, ...this.bullets, ...this.boxes].forEach(entity => {
      if (entity.x < 0) entity.x = this.gameWidth;
      if (entity.x > this.gameWidth) entity.x = 0;
      entity.update(delta);
    });

    // Dummy Enemy AI (Only if offline)
    if (!this.room) {
      this.enemyShip.x += Math.sin(Date.now() / 500) * 2 * delta;
    }

    // Collisions
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      let bulletDestroyed = false;

      // Hit Enemy
      if (b.isPlayerOwned && this.checkCollision(b, this.enemyShip)) {
        this.enemyShip.hp -= b.damage;
        bulletDestroyed = true;
      }

      // Hit Box
      for (let j = this.boxes.length - 1; j >= 0; j--) {
        const box = this.boxes[j];
        if (this.checkCollision(b, box)) {
          box.hp -= b.damage;
          bulletDestroyed = true;
          if (box.hp <= 0) {
            // Last hit logic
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

    this.playerShip.updateGraphics();
    this.enemyShip.updateGraphics();

    // Update UI
    this.uiText.text = `P1 HP: ${this.playerShip.hp} | Enemy HP: ${this.enemyShip.hp} \nCharge: ${Math.max(0, Math.floor(this.playerCharge))}`;
  }

  public destroy() {
    this.destroyed = true;
    window.removeEventListener('keydown', this.handleKeyDown);
    this.app.destroy(true, { children: true });
  }
}
