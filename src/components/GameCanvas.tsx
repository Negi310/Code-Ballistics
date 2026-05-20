import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { GameManager } from '../game/GameManager';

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
  onStateUpdate?: (state: any) => void;
  onGameOver?: (winner: 'player' | 'enemy') => void;
}

const GAME_WIDTH = 800;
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
  onGameOver
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gameManagerRef = useRef<GameManager | null>(null);
  const initedRef = useRef(false);
  const [scale, setScale] = useState(1);

  const updateScale = useCallback(() => {
    if (!wrapperRef.current) return;
    const availW = wrapperRef.current.clientWidth;
    const availH = wrapperRef.current.clientHeight;
    const scaleX = availW / GAME_WIDTH;
    const scaleY = availH / GAME_HEIGHT;
    setScale(Math.min(scaleX, scaleY, 1)); // 1以上には拡大しない
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [updateScale]);

  useImperativeHandle(ref, () => ({
    fireBullet: (slot?: number) => {
      if (gameManagerRef.current) {
        gameManagerRef.current.fireBullet(slot);
      }
    },
    setCompression: (val: number) => {
      if (gameManagerRef.current) {
        gameManagerRef.current.setCompression(val);
      }
    },
    updateSkin: (pixelData: number[], color?: number, shape?: string) => {
      if (gameManagerRef.current) {
        gameManagerRef.current.updatePlayerSkin(pixelData, color, shape);
      }
    }
  }));

  useEffect(() => {
    if (!containerRef.current || initedRef.current) return;
    initedRef.current = true;

    const gm = new GameManager(containerRef.current);
    gameManagerRef.current = gm;
    gm.init({ 
      playerColor, 
      playerShape, 
      playerPixelData,
      room, 
      opponentData,
      isPreview,
      onStateUpdate,
      onGameOver
    }).catch(console.error);

    return () => {
      gm.destroy();
      gameManagerRef.current = null;
      initedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (gameManagerRef.current) {
      if (isRunning) {
        gameManagerRef.current.start(playerCodes);
      } else {
        gameManagerRef.current.pause();
      }
    }
  }, [isRunning, playerCodes]);

  return (
    <div
      ref={wrapperRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#0a0a0a',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${GAME_WIDTH}px`,
          height: `${GAME_HEIGHT}px`,
          transform: `scale(${scale})`,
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
