import type { EventBus } from '../core/EventBus';

export class NetworkSystem {
  private socket: any = null;
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  public async connect(_room: string): Promise<void> {
    const { socket } = await import('../../network/socket');
    this.socket = socket;
    socket.on('game_event', (data: any) => this.handleRemoteEvent(data));
  }

  public emitPlayerMove(room: string, x: number): void {
    this.socket?.emit('game_event', { room, type: 'player_move', x });
  }

  public emitPlayerFire(room: string): void {
    this.socket?.emit('game_event', { room, type: 'player_fire' });
  }

  private handleRemoteEvent(data: any): void {
    if (data.type === 'player_move') {
      this.eventBus.emit('NOTIFICATION', { message: '', color: 0 }); // 位置同期はGameEngineで処理
      // GameEngineが購読してenemyShip.xを更新する
    }
    if (data.type === 'player_fire') {
      // GameEngineが購読して敵弾を発射する
    }
  }

  public getSocket(): any { return this.socket; }
}
