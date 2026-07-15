import type { EventBus } from '../core/EventBus';

interface GameSocket {
  connected: boolean;
  connect: () => unknown;
  on: (event: string, listener: (data: unknown) => void) => unknown;
  off: (event: string, listener: (data: unknown) => void) => unknown;
  emit: (event: string, ...args: unknown[]) => unknown;
}

type SocketLoader = () => Promise<GameSocket>;

export interface PlayerFireAck {
  ok: boolean;
  matchId?: string;
  shotSequence?: number;
  shotSeed?: string;
  error?: string;
}

type PendingFireRequest = (result: PlayerFireAck) => void;

const defaultSocketLoader: SocketLoader = async () => {
  const { socket } = await import('../../network/socket');
  return socket as unknown as GameSocket;
};

export type RemoteGameEvent = Record<string, unknown> & {
  room: string;
  type: 'player_state' | 'player_fire';
};

const MAX_REMOTE_EVENT_BUFFER = 2048;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizePlayerFireAck(value: unknown): PlayerFireAck {
  if (!value || typeof value !== 'object') return { ok: false, error: 'invalid_ack' };
  const ack = value as Record<string, unknown>;
  if (ack.ok !== true) {
    return {
      ok: false,
      error: typeof ack.error === 'string' ? ack.error : 'player_fire_rejected',
    };
  }

  const shotSequence = Number(ack.shotSequence);
  if (
    !Number.isSafeInteger(shotSequence)
    || shotSequence < 1
    || typeof ack.shotSeed !== 'string'
    || ack.shotSeed.length === 0
    || ack.shotSeed.length > 256
  ) {
    return { ok: false, error: 'invalid_ack' };
  }

  return {
    ok: true,
    matchId: typeof ack.matchId === 'string' ? ack.matchId : undefined,
    shotSequence,
    shotSeed: ack.shotSeed,
  };
}

export class NetworkSystem {
  private socket: GameSocket | null = null;
  private room: string | null = null;
  private readonly eventBus: EventBus;
  private readonly loadSocket: SocketLoader;
  private remoteEvents: RemoteGameEvent[] = [];
  private connectGeneration = 0;
  private readonly pendingFireRequests = new Set<PendingFireRequest>();
  private readonly handleSocketGameEvent = (data: unknown) => this.handleRemoteEvent(data);

  constructor(eventBus: EventBus, loadSocket: SocketLoader = defaultSocketLoader) {
    this.eventBus = eventBus;
    this.loadSocket = loadSocket;
  }

  public async connect(room: string): Promise<void> {
    const generation = ++this.connectGeneration;
    this.room = room;
    this.remoteEvents = [];
    const socket = await this.loadSocket();
    if (generation !== this.connectGeneration || this.room !== room) return;

    this.socket?.off('game_event', this.handleSocketGameEvent);
    this.socket = socket;
    socket.off('game_event', this.handleSocketGameEvent);
    socket.on('game_event', this.handleSocketGameEvent);
    if (!socket.connected) socket.connect();
  }

  public emitPlayerState(room: string, payload: {
    x: number;
    vx: number;
    selectedSlot: number;
    unlockedSlots: number;
    charge: number;
    tick: number;
  }): void {
    if (this.socket?.connected) {
      this.socket.emit('game_event', { room, type: 'player_state', ...payload });
    }
  }

  public emitPlayerFire(
    room: string,
    slot: number,
    x: number,
    timeoutMs = 2000,
  ): Promise<PlayerFireAck> {
    const socket = this.socket;
    if (!socket?.connected) return Promise.resolve({ ok: false, error: 'not_connected' });

    return new Promise((resolve) => {
      let settled = false;
      const finish: PendingFireRequest = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        this.pendingFireRequests.delete(finish);
        resolve(result);
      };

      this.pendingFireRequests.add(finish);
      const timeoutId = setTimeout(
        () => finish({ ok: false, error: 'player_fire_timeout' }),
        Math.max(0, timeoutMs),
      );

      try {
        socket.emit(
          'game_event',
          { room, type: 'player_fire', slot, x },
          (ack: unknown) => finish(normalizePlayerFireAck(ack)),
        );
      } catch {
        finish({ ok: false, error: 'player_fire_failed' });
      }
    });
  }

  public drainRemoteEvents(): RemoteGameEvent[] {
    const events = this.remoteEvents;
    this.remoteEvents = [];
    return events;
  }

  private handleRemoteEvent(data: unknown): void {
    if (!this.room || !isRecord(data) || data.room !== this.room) return;
    if (data.type === 'player_state' || data.type === 'player_fire') {
      if (this.remoteEvents.length >= MAX_REMOTE_EVENT_BUFFER) this.remoteEvents.shift();
      this.remoteEvents.push(data as RemoteGameEvent);
    } else if (data.type) {
      this.eventBus.emit('NOTIFICATION', { message: String(data.type), color: 0x22d3ee });
    }
  }

  public getSocket(): GameSocket | null { return this.socket; }

  public dispose(): void {
    this.connectGeneration++;
    this.socket?.off('game_event', this.handleSocketGameEvent);
    this.socket = null;
    this.room = null;
    this.remoteEvents = [];
    for (const finish of [...this.pendingFireRequests]) {
      finish({ ok: false, error: 'network_disposed' });
    }
  }
}
