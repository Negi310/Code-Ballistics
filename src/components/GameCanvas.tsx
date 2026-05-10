import { useEffect, useRef } from 'react';
import { GameManager } from '../game/GameManager';

interface GameCanvasProps {
  playerCode: string;
  isRunning: boolean;
  playerColor?: number;
  playerShape?: string;
  room?: string;
  opponentData?: any;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ playerCode, isRunning, playerColor, playerShape, room, opponentData }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameManagerRef = useRef<GameManager | null>(null);
  const initedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || initedRef.current) return;
    initedRef.current = true;

    const gm = new GameManager(containerRef.current);
    gameManagerRef.current = gm;
    gm.init({ playerColor, playerShape, room, opponentData }).catch(console.error);

    return () => {
      gm.destroy();
      gameManagerRef.current = null;
      initedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (gameManagerRef.current) {
      if (isRunning) {
        gameManagerRef.current.start(playerCode);
      } else {
        gameManagerRef.current.pause();
      }
    }
  }, [isRunning, playerCode]);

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
