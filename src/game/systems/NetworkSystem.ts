import type { EventBus } from '../core/EventBus';

export class NetworkSystem {
  private socket: any = null;
  private eventBus: EventBus;
  private remoteEvents: any[] = [];
  private readonly handleSocketGameEvent = (data: any) => this.handleRemoteEvent(data);

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  public async connect(_room: string): Promise<void> {
    const { socket } = await import('../../network/socket');
    this.socket = socket;
    socket.off('game_event', this.handleSocketGameEvent);
    socket.on('game_event', this.handleSocketGameEvent);
  }

  public emitPlayerState(room: string, payload: {
    x: number;
    vx: number;
    selectedSlot: number;
    unlockedSlots: number;
    charge: number;
    tick: number;
  }): void {
    this.socket?.emit('game_event', { room, type: 'player_state', ...payload });
  }

  public emitPlayerFire(room: string, slot: number, x: number): void {
    this.socket?.emit('game_event', { room, type: 'player_fire', slot, x });
  }

  public drainRemoteEvents(): any[] {
    const events = this.remoteEvents;
    this.remoteEvents = [];
    return events;
  }

  private handleRemoteEvent(data: any): void {
    if (data?.type === 'player_state' || data?.type === 'player_fire') {
      this.remoteEvents.push(data);
    } else if (data?.type) {
      this.eventBus.emit('NOTIFICATION', { message: String(data.type), color: 0x22d3ee });
    }
  }

  public getSocket(): any { return this.socket; }
}
