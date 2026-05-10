import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { socket } from '../network/socket';
import { loadPlayerState, getBulletCode } from '../data/playerState';

const MatchingScreen = () => {
  const { navigate, goBack, params } = useNavigation();
  const passphrase = params.passphrase || '';
  const [dots, setDots] = useState('');
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const dotInterval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    const timeInterval = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);

    socket.connect();

    const playerState = loadPlayerState();
    const characterId = params.characterId || 'striker';
    const bulletCode = getBulletCode(playerState, characterId, 0);

    const playerData = {
      characterId,
      bulletCode,
      passphrase
    };

    socket.emit('join_queue', playerData);

    socket.on('match_found', (data) => {
      // data contains: room, opponentData, isPlayer1
      navigate('battle', { 
        mode: 'online', 
        characterId,
        room: data.room,
        opponentData: data.opponentData
      });
    });

    return () => {
      clearInterval(dotInterval);
      clearInterval(timeInterval);
      socket.off('match_found');
      socket.disconnect();
    };
  }, [navigate, params.characterId]);

  return (
    <div className="screen">
      <div className="bg-grid" />
      <div className="bg-vignette" />

      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32 }}>
        <div className="spinner" />

        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
            letterSpacing: 3, color: 'var(--color-text-primary)', marginBottom: 8,
          }}>
            SEARCHING{dots}
          </div>
          <div style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>
            対戦相手を検索中
          </div>
          <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 8, fontFamily: 'var(--font-mono)' }}>
            {elapsed}s
          </div>
        </div>

        {passphrase && (
          <div className="glass-panel" style={{ padding: '12px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', fontFamily: 'var(--font-display)', letterSpacing: 1, marginBottom: 4 }}>
              PASSPHRASE
            </div>
            <div style={{ fontSize: 16, color: 'var(--color-accent-cyan)', fontFamily: 'var(--font-mono)' }}>
              {passphrase}
            </div>
          </div>
        )}

        <button className="neon-btn neon-btn--rose" onClick={goBack}>
          ✕ Cancel
        </button>
      </div>
    </div>
  );
};

export default MatchingScreen;
