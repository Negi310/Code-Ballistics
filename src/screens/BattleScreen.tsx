import { useEffect, useRef, useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import GameCanvas from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';
import { loadPlayerState, getBulletCode } from '../data/playerState';
import { getCharacterById } from '../data/characters';
import { socket } from '../network/socket';
import { useAuth } from '../contexts/useAuth';

const BattleScreen = () => {
  const { navigate, params } = useNavigation();
  const auth = useAuth();
  const characterId = params.characterId || 'striker';
  const playerState = loadPlayerState();
  const character = getCharacterById(characterId);
  const opponentCharacter = getCharacterById(params.opponentData?.characterId || '');

  const [gameState, setGameState] = useState({
    playerHp: 100,
    enemyHp: 100,
    playerCost: 0,
    playerSlotCosts: [1, 1, 1],
    selectedSlot: 0,
    unlockedSlots: 1,
    enemyCharge: 0,
    enemyCost: 0,
    enemySlotCosts: [1, 1, 1],
    enemySelectedSlot: 1,
    enemyUnlockedSlots: 1,
    compression: 0,
    playerCharge: 0,
  });

  const [winner, setWinner] = useState<'player' | 'enemy' | null>(null);
  const [isMenuPromptOpen, setIsMenuPromptOpen] = useState(false);
  const [onlineResult, setOnlineResult] = useState<{ result: string; ratingDelta: number; rating: number } | null>(null);
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  const reportedResultRef = useRef(false);
  const latestStateRef = useRef(gameState);

  const skin = playerState.customSkins[characterId];
  const playerColor = skin?.color ?? character?.color;
  const playerShape = skin?.shape ?? character?.shape;

  const bulletCodes = [
    getBulletCode(playerState, characterId, 0),
    getBulletCode(playerState, characterId, 1),
    getBulletCode(playerState, characterId, 2),
  ];

  const playerName = character?.name || 'UNIT-01';
  const enemyName = params.mode === 'online'
    ? params.opponentData?.username || opponentCharacter?.name || 'NETWORK HOSTILE'
    : 'SIMULATED TARGET';
  const enemyProfileCharacter = params.mode === 'online' ? opponentCharacter : character;
  const chargeReady = gameState.playerCharge <= 0;
  const arenaStatus = winner
    ? winner === 'player'
      ? 'TARGET ELIMINATED'
      : 'PLAYER SYSTEM FAILURE'
    : chargeReady
      ? 'LIVE FIRE READY'
      : 'CAPACITOR RECYCLING';

  const slotSummaries = [0, 1, 2].map((slotIndex) => {
    const config = playerState.bulletConfigs[characterId]?.[slotIndex];
    const defaultPreset = character?.defaultBullets[slotIndex];
    const label = config?.useDefault
      ? defaultPreset?.name || `Slot 0${slotIndex + 1}`
      : `Custom 0${slotIndex + 1}`;
    const detail = config?.useDefault
      ? `DEFAULT / ${Math.max(1, bulletCodes[slotIndex].split('\n').filter(Boolean).length)} LN`
      : `CUSTOM / ${Math.max(1, bulletCodes[slotIndex].split('\n').filter(Boolean).length)} LN`;

    return {
      key: ['Q', 'W', 'E'][slotIndex],
      label,
      detail,
      locked: slotIndex >= gameState.unlockedSlots,
      selected: gameState.selectedSlot === slotIndex,
    };
  });

  const enemySlotSummaries = [0, 1, 2].map((slotIndex) => {
    const defaultPreset = enemyProfileCharacter?.defaultBullets[slotIndex];
    return {
      key: ['Q', 'W', 'E'][slotIndex],
      label: defaultPreset?.name || `Slot 0${slotIndex + 1}`,
      detail: `PATTERN / ${slotIndex === gameState.enemySelectedSlot ? 'ARMED' : 'STANDBY'}`,
      locked: slotIndex >= gameState.enemyUnlockedSlots,
      selected: gameState.enemySelectedSlot === slotIndex,
    };
  });

  const handleStateUpdate = (state: typeof gameState) => {
    latestStateRef.current = state;
    setGameState(state);
  };

  const handleGameOver = (win: 'player' | 'enemy') => {
    setWinner(win);
    if (params.mode === 'online' && params.matchId && !reportedResultRef.current) {
      reportedResultRef.current = true;
      setResultStatus('SERVER JUDGEMENT PENDING');
      socket.emit('report_game_over', {
        matchId: params.matchId,
        winner: win,
        snapshot: latestStateRef.current,
      });
    }
  };

  const handleReturnToMenu = () => {
    setIsMenuPromptOpen(false);
    navigate('menu');
  };

  const handleRetry = () => {
    navigate('charSelect', {
      mode: params.mode,
      characterId,
      passphrase: params.passphrase,
    });
  };

  useEffect(() => {
    if (params.mode !== 'online') return;
    const handleMatchFinished = (result: { result: string; ratingDelta: number; rating: number }) => {
      setOnlineResult(result);
      setResultStatus(null);
      auth.refresh();
    };
    const handleResultPending = () => {
      setResultStatus('WAITING FOR OPPONENT CONFIRMATION');
    };
    const handleResultRejected = () => {
      setResultStatus('SERVER REJECTED RESULT SNAPSHOT');
    };
    const handleResultDisputed = () => {
      setResultStatus('RESULT DISPUTED');
    };

    socket.on('match_finished', handleMatchFinished);
    socket.on('result_pending', handleResultPending);
    socket.on('result_rejected', handleResultRejected);
    socket.on('result_disputed', handleResultDisputed);
    return () => {
      socket.off('match_finished', handleMatchFinished);
      socket.off('result_pending', handleResultPending);
      socket.off('result_rejected', handleResultRejected);
      socket.off('result_disputed', handleResultDisputed);
    };
  }, [auth, params.mode]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();

      if (winner) {
        setIsMenuPromptOpen(true);
        return;
      }

      setIsMenuPromptOpen((current) => !current);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [winner]);

  return (
    <div className="screen screen--battle screen--ui-glow" style={{ background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="crt-overlay" />

      <div className="app-container app-container--bloom battle-shell">
        <header className="top-frame battle-header">
          <div className="battle-header__left">
            <div className="battle-brand">
              <div className="battle-brand__title">CODE: BALLISTICS</div>
              <div className="battle-brand__version">v0.3.7.alpha</div>
            </div>
            <div className="frame-label neon-text battle-header__path">
              SYS_TERMINAL: //ROOT/BATTLE
            </div>
          </div>

          <div className="battle-enemy-panel">
            <div className="battle-enemy-panel__icon">
              <div className="battle-enemy-panel__icon-core" />
            </div>
            <div className="battle-enemy-panel__meta">
              <div className="battle-enemy-panel__eyebrow">ENEMY</div>
              <div className="battle-enemy-panel__name">{enemyName}</div>
              <div className="battle-enemy-panel__line">TYPE: {params.mode === 'online' ? 'REMOTE PILOT' : 'HOSTILE AI'}</div>
              <div className="battle-enemy-panel__line">PATTERN: {enemySlotSummaries[gameState.enemySelectedSlot]?.label?.toUpperCase() || 'UNKNOWN'}</div>
            </div>
          </div>
        </header>

        <main className="battle-stage-shell">
          <div className="battle-stage-frame">
            <GameCanvas
              playerCodes={bulletCodes}
              isRunning={!winner && !isMenuPromptOpen}
              playerColor={playerColor}
              playerShape={playerShape}
              playerPixelData={skin?.pixelData as number[]}
              room={params.room}
              opponentData={params.opponentData}
              onStateUpdate={handleStateUpdate}
              onGameOver={handleGameOver}
            />
          </div>

          <BattleOverlay
            player={{
              name: playerName,
              subtitle: params.mode === 'online' ? '@Relay_User' : '@Local_Pilot',
              hp: gameState.playerHp,
              charge: gameState.playerCharge,
              cost: gameState.playerCost,
              slotCosts: gameState.playerSlotCosts,
              unlockedSlots: gameState.unlockedSlots,
              selectedSlot: gameState.selectedSlot,
              slots: slotSummaries,
            }}
            enemy={{
              name: enemyName,
              subtitle: params.mode === 'online' ? 'REMOTE PILOT' : 'HOSTILE AI',
              hp: gameState.enemyHp,
              charge: gameState.enemyCharge,
              cost: gameState.enemyCost,
              slotCosts: gameState.enemySlotCosts,
              unlockedSlots: gameState.enemyUnlockedSlots,
              selectedSlot: gameState.enemySelectedSlot,
              slots: enemySlotSummaries,
            }}
          />

          <div className="battle-player-chip">
            <div className="battle-player-chip__eyebrow">PLAYER</div>
            <div className="battle-player-chip__name">{playerName}</div>
            <div className="battle-player-chip__handle">{params.mode === 'online' ? '@New_Algorithm' : '@Sandbox_Pilot'}</div>
          </div>

          <div className="battle-footer">
            <span>SYS_TERMINAL //ROOT/BATTLE</span>
            <span className={chargeReady ? 'battle-footer__status battle-footer__status--ready' : 'battle-footer__status'}>
              {arenaStatus}
            </span>
            <span>DIFFICULTY: STANDARD</span>
            <span>{params.mode === 'online' ? 'LATENCY: 12ms' : 'LATENCY: LOCAL'}</span>
            <span>{params.room ? `ROOM ${String(params.room).slice(-6).toUpperCase()}` : 'SIM OFFLINE'}</span>
            <span>{isMenuPromptOpen ? 'ESC MENU PROMPT OPEN' : 'ESC MENU'}</span>
            <span className={`battle-footer__dot ${winner ? '' : 'battle-footer__dot--live'}`} />
          </div>

          {winner && (
            <div className="battle-result">
              <div className={`battle-result__card ${winner === 'player' ? 'battle-result__card--victory' : 'battle-result__card--defeat'}`}>
                <div className="battle-result__label">BATTLE RESULT</div>
                <div className="battle-result__title">
                  {winner === 'player' ? 'VICTORY' : 'DEFEATED'}
                </div>
                <div className="battle-result__subtitle">
                  {onlineResult
                    ? `RATE ${onlineResult.rating} (${onlineResult.ratingDelta >= 0 ? '+' : ''}${onlineResult.ratingDelta})`
                    : resultStatus || `MISSION ${winner === 'player' ? 'ACCOMPLISHED' : 'FAILED'}`}
                </div>
                <div className="battle-result__hint">PRESS ESC TO OPEN MENU RETURN PROMPT</div>
                <div className="battle-result__actions">
                  <button className="neon-btn neon-btn--cyan" onClick={handleRetry}>
                    RETRY
                  </button>
                </div>
              </div>
            </div>
          )}

          {isMenuPromptOpen && (
            <div className="battle-confirm">
              <div className="battle-confirm__card">
                <div className="battle-confirm__label">SYSTEM PROMPT</div>
                <div className="battle-confirm__title">RETURN TO MENU?</div>
                <div className="battle-confirm__copy">
                  {winner ? 'BATTLE RESULT SCREEN WILL CLOSE.' : 'CURRENT BATTLE PROGRESS WILL BE ABANDONED.'}
                </div>
                <div className="battle-confirm__hint">ESC TO CLOSE</div>
                <div className="battle-confirm__actions">
                  <button className="neon-btn neon-btn--amber" onClick={() => setIsMenuPromptOpen(false)}>
                    {winner ? 'STAY ON RESULT' : 'CONTINUE BATTLE'}
                  </button>
                  <button className="neon-btn neon-btn--cyan" onClick={handleReturnToMenu}>
                    RETURN TO MENU
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default BattleScreen;
