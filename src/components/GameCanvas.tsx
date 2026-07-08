import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { GameEngine } from '../game/core/GameEngine';
import type { GameEngineConfig, GameStateSnapshot } from '../game/core/GameEngine';

export interface GameCanvasRef {
  fireBullet: (slot?: number) => void;
  setCompression: (val: number) => void;
  updateSkin: (pixelData: number[], color?: number, shape?: string) => void;
}

interface GameCanvasProps {
  playerCodes: string[];
  isRunning: boolean;
  playerColor?: number;
  playerShape?: string;
  playerPixelData?: number[];
  room?: string;
  opponentData?: any;
  isPreview?: boolean;
  onStateUpdate?: (state: GameStateSnapshot) => void;
  onGameOver?: (winner: 'player' | 'enemy') => void;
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
  opponentData,
  isPreview,
  onStateUpdate,
  onGameOver,
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const initedRef = useRef(false);
  const [scale, setScale] = useState({ x: 1, y: 1 });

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
      playerShape: playerShape as any,
      playerPixelData,
      room,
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
    };
  }, []);

  useEffect(() => {
    if (!gameEngineRef.current) return;
    if (isRunning) {
      gameEngineRef.current.start(playerCodes);
    } else {
      gameEngineRef.current.pause();
    }
  }, [isRunning, playerCodes]);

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
