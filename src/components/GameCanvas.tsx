import { useEffect, useRef } from 'react';
import { GameManager } from '../game/GameManager';

interface GameCanvasProps {
  playerCodes: string[];
  isRunning: boolean;
  playerColor?: number;
  playerShape?: string;
  playerPixelData?: number[];
  room?: string;
  opponentData?: any;
  onStateUpdate?: (state: any) => void;
  onGameOver?: (winner: 'player' | 'enemy') => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  playerCodes, 
  isRunning, 
  playerColor, 
  playerShape, 
  playerPixelData,
  room, 
  opponentData,
  onStateUpdate,
  onGameOver
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameManagerRef = useRef<GameManager | null>(null);
  const initedRef = useRef(false);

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
    <div className="w-full h-full bg-neutral-950 flex justify-center items-center">
      <div
        ref={containerRef}
        style={{
          width: '800px',
          height: '1000px',
          maxWidth: '100vw',
          maxHeight: '100vh',
        }}
      />
    </div>
  );
};

export default GameCanvas;
