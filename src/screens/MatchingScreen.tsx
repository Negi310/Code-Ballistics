import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/useNavigation';
import { socket } from '../network/socket';
import {
  createMatchmakingSession,
  localizeMatchStart,
  type MatchmakingSession,
} from '../network/matchmakingSession';
import { loadPlayerState, getBulletCode } from '../data/playerState';
import { useAuth } from '../contexts/useAuth';

const MatchingScreen = () => {
  const { navigate, goBack, params } = useNavigation();
  const { loading: authLoading, user, refresh: refreshAuth } = useAuth();
  const passphrase = params.passphrase || '';
  const [dots, setDots] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const matchmakingSessionRef = useRef<MatchmakingSession | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;

    const dotInterval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    const timeInterval = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);

    const playerState = loadPlayerState();
    const characterId = params.characterId || 'striker';
    const bulletCodes = [
      getBulletCode(playerState, characterId, 0),
      getBulletCode(playerState, characterId, 1),
      getBulletCode(playerState, characterId, 2),
    ];

    const playerData = {
      characterId,
      bulletCodes,
      passphrase
    };

    const matchmakingSession = createMatchmakingSession({
      socket,
      playerData,
      onMatchFound: (data) => {
        navigate('battle', {
          mode: 'online',
          characterId,
          matchId: data.matchId,
          room: data.room,
          seed: data.seed,
          isPlayer1: data.isPlayer1,
          startsAt: localizeMatchStart(data),
          opponentData: data.opponentData,
          passphrase,
        });
      },
      onConnectError: (connectError) => {
        const message = connectError.message || 'connection_failed';
        setError(message);
        if (message === 'login_required') void refreshAuth();
      },
      onMatchmakingError: (data) => {
        const message = data.error || 'matchmaking_failed';
        setError(message);
        if (message === 'login_required') void refreshAuth();
      },
    });
    matchmakingSessionRef.current = matchmakingSession;
    matchmakingSession.start();

    return () => {
      clearInterval(dotInterval);
      clearInterval(timeInterval);
      matchmakingSession.dispose();
      if (matchmakingSessionRef.current === matchmakingSession) {
        matchmakingSessionRef.current = null;
      }
    };
  }, [authLoading, navigate, params.characterId, passphrase, refreshAuth, user]);

  const displayedError = !authLoading && !user ? 'login_required' : error;

  const handleAbortMatchmaking = () => {
    matchmakingSessionRef.current?.cancel();
    goBack();
  };

  return (
    <div className="screen">
      <div className="bg-dot-matrix" />
      <div className="bg-vignette" />
      <div className="crt-overlay"></div>

      <div className="terminal-container" style={{ alignItems: 'center', justifyContent: 'center', gap: 32 }}>
        <div className="spinner" />

        <div style={{ textAlign: 'center' }}>
          <div className="neon-text" style={{
            fontFamily: 'var(--font-title)', fontSize: '2.5rem', fontWeight: 400,
            letterSpacing: 4, color: 'var(--color-green)', marginBottom: 8,
          }}>
            SEARCHING{dots}
          </div>
          <div style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', color: 'var(--color-text-secondary)' }}>
            [ CONNECTING TO GLOBAL RELAY ]
          </div>
          <div style={{ fontSize: '1.5rem', color: 'var(--color-text-muted)', marginTop: 8, fontFamily: 'var(--font-title)' }}>
            {elapsed}s
          </div>
        </div>

        {passphrase && (
          <div className="glass-panel corner-container" style={{ padding: '12px 24px', textAlign: 'center', border: '1px dashed rgba(0,255,65,0.4)', background: 'rgba(0,255,65,0.03)' }}>
            <div className="corner-bracket" style={{ top: 0, left: 0, borderTop: '2px solid var(--color-green)', borderLeft: '2px solid var(--color-green)' }}></div>
            <div className="corner-bracket" style={{ bottom: 0, right: 0, borderBottom: '2px solid var(--color-green)', borderRight: '2px solid var(--color-green)' }}></div>
            <div style={{ fontSize: '1rem', color: 'var(--color-green)', fontFamily: 'var(--font-title)', letterSpacing: 2, marginBottom: 4 }}>
              PASSPHRASE
            </div>
            <div style={{ fontSize: '1.8rem', color: 'var(--color-white)', fontFamily: 'var(--font-title)' }}>
              {passphrase}
            </div>
          </div>
        )}

        {displayedError && (
          <div style={{ color: 'var(--color-red)', fontFamily: 'var(--font-mono)', fontSize: '1rem' }}>
            {displayedError}
          </div>
        )}

        <button className="neon-btn neon-btn--red" onClick={handleAbortMatchmaking} style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', padding: '8px 24px' }}>
          [ ABORT MATCHMAKING ]
        </button>
      </div>
    </div>
  );
};

export default MatchingScreen;
