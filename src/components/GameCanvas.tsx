import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle, useMemo } from 'react';
import { GameEngine } from '../game/core/GameEngine';
import type { GameEngineConfig, GameStateSnapshot, OpponentData } from '../game/core/GameEngine';

export interface GameCanvasRef {
  fireBullet: (slot?: number) => void;
  setCompression: (val: number) => void;
  updateSkin: (pixelData: number[], color?: number, shape?: string) => void;
}

interface GameCanvasProps {
  playerCodes: string[];
  isRunning: boolean;
  playerColor?: number;
  playerShape?: GameEngineConfig['playerShape'];
  playerPixelData?: number[];
  room?: string;
  seed?: string;
  isPlayer1?: boolean;
  startsAt?: number;
  opponentData?: OpponentData;
  isPreview?: boolean;
  onStateUpdate?: (state: GameStateSnapshot) => void;
  onGameOver?: (winner: 'player' | 'enemy', snapshot: GameStateSnapshot) => void;
}

const GAME_WIDTH = 1040;
const GAME_HEIGHT = 1000;

const GameCanvas = forwardRef<GameCanvasRef, GameCanvasProps>(({
  playerCodes,
  isRunning,
  playerColor,
  playerShape,
  playerPixelData,
  room,
  seed,
  isPlayer1,
  startsAt,
  opponentData,
  isPreview,
  onStateUpdate,
  onGameOver,
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const initedRef = useRef(false);
  const lastStartedCodesKeyRef = useRef<string | null>(null);
  const [scale, setScale] = useState({ x: 1, y: 1 });
  const playerCodesKey = useMemo(() => JSON.stringify(playerCodes), [playerCodes]);
  const stablePlayerCodes = useMemo(
    () => JSON.parse(playerCodesKey) as string[],
    [playerCodesKey],
  );

  const updateScale = useCallback(() => {
    if (!wrapperRef.current) return;
    const availW = wrapperRef.current.clientWidth;
    const availH = wrapperRef.current.clientHeight;
    const scaleY = Math.max(availH / GAME_HEIGHT, 0.01);
    const scaleX = Math.max(availW / GAME_WIDTH, 0.01);
    setScale({
      x: scaleX,
      y: scaleY,
    });
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [updateScale]);

  useImperativeHandle(ref, () => ({
    fireBullet: (slot?: number) => {
      gameEngineRef.current?.fireBullet(slot);
    },
    setCompression: (val: number) => {
      gameEngineRef.current?.setCompression(val);
    },
    updateSkin: (pixelData: number[], color?: number, shape?: string) => {
      gameEngineRef.current?.updatePlayerSkin(pixelData, color, shape);
    },
  }));

  useEffect(() => {
    if (!containerRef.current || initedRef.current) return;
    initedRef.current = true;

    const ge = new GameEngine();
    gameEngineRef.current = ge;

    const config: GameEngineConfig = {
      playerColor,
      playerShape,
      playerPixelData,
      room,
      seed,
      isPlayer1,
      opponentData,
      isPreview,
      onStateUpdate,
      onGameOver,
    };

    ge.init(containerRef.current, config).catch(console.error);

    return () => {
      ge.destroy();
      gameEngineRef.current = null;
      initedRef.current = false;
      lastStartedCodesKeyRef.current = null;
    };
    // A mounted canvas represents one immutable match. Recreating the engine on
    // each 60 fps Battle render would reset simulation and socket state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!gameEngineRef.current) return;
    let startTimer: ReturnType<typeof setTimeout> | undefined;
    if (isRunning) {
      const delay = Math.max(0, (startsAt ?? 0) - Date.now());
      const startOrResume = () => {
        const engine = gameEngineRef.current;
        if (!engine) return;
        if (lastStartedCodesKeyRef.current === playerCodesKey) {
          engine.resume();
          return;
        }
        engine.start(stablePlayerCodes);
        lastStartedCodesKeyRef.current = playerCodesKey;
      };
      if (delay > 0) {
        startTimer = setTimeout(startOrResume, delay);
      } else {
        startOrResume();
      }
    } else {
      gameEngineRef.current.pause();
    }
    return () => {
      if (startTimer) clearTimeout(startTimer);
    };
  }, [isRunning, playerCodesKey, stablePlayerCodes, startsAt]);

  return (
    <div
      ref={wrapperRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'transparent',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: `${GAME_WIDTH}px`,
          height: `${GAME_HEIGHT}px`,
          transform: `translate(-50%, -50%) scale(${scale.x}, ${scale.y})`,
          transformOrigin: 'center center',
          flexShrink: 0,
        }}
      >
        <div
          ref={containerRef}
          style={{
            width: `${GAME_WIDTH}px`,
            height: `${GAME_HEIGHT}px`,
          }}
        />
      </div>
    </div>
  );
});

export default GameCanvas;
