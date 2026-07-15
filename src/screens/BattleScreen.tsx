import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '../contexts/useNavigation';
import GameCanvas from '../components/GameCanvas';
import BattleOverlay from '../components/BattleOverlay';
import { loadPlayerState, getBulletCode } from '../data/playerState';
import { getCharacterById } from '../data/characters';
import { socket } from '../network/socket';
import { createMatchExitSession } from '../network/matchExit';
import { recoverRejectedResult, requestResumeMatchStatus } from '../network/matchRecovery';
import { useAuth } from '../contexts/useAuth';
import type { GameStateSnapshot } from '../game/core/GameEngine';
import {
  describeServerEvent,
  isEventForMatch,
  normalizeMatchFinishedEvent,
  type BattleOutcome,
  type MatchFinishedEvent,
} from '../network/matchResult';
import {
  canUseBattleExitActions,
  shouldForfeitOnExit,
  shouldRunBattleSimulation,
  transitionOnlineBattlePhase,
  type OnlineBattleEvent,
  type OnlineBattlePhase,
} from '../network/battleFlow';

const INITIAL_GAME_STATE: GameStateSnapshot = {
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
};

function getOutcomeTitle(outcome: BattleOutcome): string {
  switch (outcome) {
    case 'win': return 'VICTORY';
    case 'loss': return 'DEFEATED';
    case 'forfeit': return 'FORFEITED';
    case 'disconnect': return 'CONNECTION LOST';
    case 'draw': return 'DRAW';
    case 'cancelled': return 'MATCH CANCELLED';
    case 'server_error': return 'SERVER ERROR';
  }
}

const BattleScreen = () => {
  const { navigate, params } = useNavigation();
  const { refresh: refreshAuth } = useAuth();
  const characterId = params.characterId || 'striker';
  const playerState = useMemo(() => loadPlayerState(), []);
  const character = getCharacterById(characterId);
  const opponentCharacter = getCharacterById(params.opponentData?.characterId || '');

  const [gameState, setGameState] = useState<GameStateSnapshot>(INITIAL_GAME_STATE);

  const [battleOutcome, setBattleOutcome] = useState<BattleOutcome | null>(null);
  const [isMenuPromptOpen, setIsMenuPromptOpen] = useState(false);
  const [onlineResult, setOnlineResult] = useState<MatchFinishedEvent | null>(null);
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  const [onlinePhase, setOnlinePhase] = useState<OnlineBattlePhase>('active');
  const reportedResultRef = useRef(false);
  const leavingMatchRef = useRef(false);
  const onlinePhaseRef = useRef<OnlineBattlePhase>('active');
  const transitionOnlinePhase = useCallback((event: OnlineBattleEvent) => {
    const nextPhase = transitionOnlineBattlePhase(onlinePhaseRef.current, event);
    onlinePhaseRef.current = nextPhase;
    setOnlinePhase(nextPhase);
  }, []);
  const matchExit = useMemo(
    () => createMatchExitSession(socket, params.matchId),
    [params.matchId],
  );

  const skin = playerState.customSkins[characterId];
  const playerColor = skin?.color ?? character?.color;
  const savedShape = skin?.shape;
  const playerShape = savedShape === 'rect'
    || savedShape === 'triangle'
    || savedShape === 'diamond'
    || savedShape === 'hexagon'
    ? savedShape
    : character?.shape;

  const bulletCodes = useMemo(() => [
    getBulletCode(playerState, characterId, 0),
    getBulletCode(playerState, characterId, 1),
    getBulletCode(playerState, characterId, 2),
  ], [characterId, playerState]);

  const playerName = character?.name || 'UNIT-01';
  const enemyName = params.mode === 'online'
    ? params.opponentData?.username || opponentCharacter?.name || 'NETWORK HOSTILE'
    : 'SIMULATED TARGET';
  const enemyProfileCharacter = params.mode === 'online' ? opponentCharacter : character;
  const chargeReady = gameState.playerCharge <= 0;
  const arenaStatus = battleOutcome
    ? battleOutcome === 'win'
      ? 'TARGET ELIMINATED'
      : battleOutcome === 'draw'
        ? 'BATTLE DRAWN'
        : battleOutcome === 'cancelled'
          ? 'MATCH CANCELLED'
          : battleOutcome === 'server_error'
            ? 'SERVER FAILURE'
            : 'PLAYER SYSTEM FAILURE'
    : chargeReady
      ? 'LIVE FIRE READY'
      : 'CAPACITOR RECYCLING';

  const slotSummaries = useMemo(() => [0, 1, 2].map((slotIndex) => {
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
  }), [bulletCodes, character, characterId, gameState.selectedSlot, gameState.unlockedSlots, playerState]);

  const enemySlotSummaries = useMemo(() => [0, 1, 2].map((slotIndex) => {
    const defaultPreset = enemyProfileCharacter?.defaultBullets[slotIndex];
    return {
      key: ['Q', 'W', 'E'][slotIndex],
      label: defaultPreset?.name || `Slot 0${slotIndex + 1}`,
      detail: `PATTERN / ${slotIndex === gameState.enemySelectedSlot ? 'ARMED' : 'STANDBY'}`,
      locked: slotIndex >= gameState.enemyUnlockedSlots,
      selected: gameState.enemySelectedSlot === slotIndex,
    };
  }), [enemyProfileCharacter, gameState.enemySelectedSlot, gameState.enemyUnlockedSlots]);

  const handleStateUpdate = (state: GameStateSnapshot) => {
    setGameState(state);
  };

  const handleGameOver = (win: 'player' | 'enemy', snapshot: GameStateSnapshot) => {
    setBattleOutcome(win === 'player' ? 'win' : 'loss');
    if (params.mode !== 'online') return;

    setIsMenuPromptOpen(false);
    if (!params.matchId) {
      transitionOnlinePhase('server_terminal');
      setBattleOutcome('server_error');
      setResultStatus('MATCH ID MISSING');
      return;
    }

    if (!reportedResultRef.current) {
      reportedResultRef.current = true;
      transitionOnlinePhase('local_game_over');
      setResultStatus('SERVER JUDGEMENT PENDING');
      socket.emit('report_game_over', {
        matchId: params.matchId,
        winner: win,
        snapshot,
      });
    }
  };

  const handleReturnToMenu = async () => {
    const phase = onlinePhaseRef.current;
    if (
      leavingMatchRef.current
      || !canUseBattleExitActions(params.mode, phase)
    ) return;
    leavingMatchRef.current = true;
    try {
      setIsMenuPromptOpen(false);
      if (shouldForfeitOnExit(params.mode, params.matchId, phase)) {
        await matchExit.leave();
      }
      navigate('menu');
    } finally {
      leavingMatchRef.current = false;
    }
  };

  const handleRetry = async () => {
    const phase = onlinePhaseRef.current;
    if (
      leavingMatchRef.current
      || !canUseBattleExitActions(params.mode, phase)
    ) return;
    leavingMatchRef.current = true;
    try {
      if (shouldForfeitOnExit(params.mode, params.matchId, phase)) {
        await matchExit.leave();
      }
      navigate('charSelect', {
        mode: params.mode,
        characterId,
        passphrase: params.passphrase,
      });
    } finally {
      leavingMatchRef.current = false;
    }
  };

  useEffect(() => {
    if (params.mode !== 'online') return;
    let disposed = false;
    let recoveringRejectedResult = false;
    const handleMatchFinished = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      const result = normalizeMatchFinishedEvent(value);
      if (!result) {
        transitionOnlinePhase('server_terminal');
        setBattleOutcome('server_error');
        setResultStatus('INVALID MATCH RESULT FROM SERVER');
        return;
      }
      transitionOnlinePhase('server_terminal');
      setOnlineResult(result);
      setBattleOutcome(result.result);
      setResultStatus(null);
      void refreshAuth();
    };
    const handleResultPending = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      setResultStatus('WAITING FOR OPPONENT CONFIRMATION');
    };
    const handleResultRejected = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      if (recoveringRejectedResult || onlinePhaseRef.current === 'terminal') return;
      transitionOnlinePhase('result_rejected');
      setIsMenuPromptOpen(false);
      const rejectionDetail = describeServerEvent(value, 'INVALID SNAPSHOT');
      setResultStatus(`SERVER REJECTED RESULT: ${rejectionDetail} — RECOVERING MATCH STATE`);

      const matchId = params.matchId;
      if (!matchId) {
        transitionOnlinePhase('server_terminal');
        setBattleOutcome('server_error');
        setResultStatus(`SERVER REJECTED RESULT: ${rejectionDetail} — MATCH ID MISSING`);
        return;
      }

      recoveringRejectedResult = true;
      void recoverRejectedResult({
        requestStatus: () => requestResumeMatchStatus(socket, matchId),
        leaveActiveMatch: () => matchExit.leave(),
        isTerminal: () => onlinePhaseRef.current === 'terminal',
        isStopped: () => disposed,
        onBeforeLeave: () => {
          if (!disposed) {
            setResultStatus(`SERVER REJECTED RESULT: ${rejectionDetail} — FORFEITING ACTIVE MATCH`);
          }
        },
        onBeforeFallbackCleanup: (error) => {
          if (!disposed) {
            setResultStatus(
              `SERVER REJECTED RESULT: ${rejectionDetail} — MATCH STATUS ${error.replaceAll('_', ' ').toUpperCase()}, CLOSING MATCH`,
            );
          }
        },
      }).then((outcome) => {
        recoveringRejectedResult = false;
        if (disposed || !outcome || outcome.kind === 'server_terminal') return;

        transitionOnlinePhase('server_terminal');
        setBattleOutcome('server_error');
        if (outcome.kind === 'status_error') {
          setResultStatus(
            `SERVER REJECTED RESULT: ${rejectionDetail} — MATCH STATUS ${outcome.error.replaceAll('_', ' ').toUpperCase()}`,
          );
          return;
        }
        setResultStatus(
          `SERVER REJECTED RESULT: ${rejectionDetail} — ${outcome.status.toUpperCase()} TERMINAL EVENT MISSING`,
        );
      });
    };
    const handleResultDisputed = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      setResultStatus('RESULT DISPUTED');
    };
    const handleMatchCancelled = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      transitionOnlinePhase('server_terminal');
      setBattleOutcome('cancelled');
      setResultStatus(`MATCH CANCELLED: ${describeServerEvent(value, 'UNKNOWN REASON')}`);
    };
    const handleServerError = (value: unknown) => {
      if (!isEventForMatch(value, params.matchId)) return;
      transitionOnlinePhase('server_terminal');
      setBattleOutcome('server_error');
      setResultStatus(`SERVER ERROR: ${describeServerEvent(value, 'INTERNAL ERROR')}`);
    };
    const requestMatchState = () => {
      if (!params.matchId) return;
      void requestResumeMatchStatus(socket, params.matchId).then((response) => {
        if (disposed || onlinePhaseRef.current === 'terminal') return;
        if (!response.ok && response.error === 'invalid_payload') {
          transitionOnlinePhase('server_terminal');
          setBattleOutcome('server_error');
          setResultStatus('INVALID MATCH ID');
        }
      });
    };

    socket.on('match_finished', handleMatchFinished);
    socket.on('result_pending', handleResultPending);
    socket.on('result_rejected', handleResultRejected);
    socket.on('result_disputed', handleResultDisputed);
    socket.on('match_cancelled', handleMatchCancelled);
    socket.on('server_error', handleServerError);
    socket.on('connect', requestMatchState);
    if (socket.connected) requestMatchState();
    return () => {
      disposed = true;
      socket.off('match_finished', handleMatchFinished);
      socket.off('result_pending', handleResultPending);
      socket.off('result_rejected', handleResultRejected);
      socket.off('result_disputed', handleResultDisputed);
      socket.off('match_cancelled', handleMatchCancelled);
      socket.off('server_error', handleServerError);
      socket.off('connect', requestMatchState);
      matchExit.disconnectTransport();
    };
  }, [matchExit, params.matchId, params.mode, refreshAuth, transitionOnlinePhase]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();

      if (!canUseBattleExitActions(params.mode, onlinePhaseRef.current)) return;

      if (battleOutcome) {
        setIsMenuPromptOpen(true);
        return;
      }

      setIsMenuPromptOpen((current) => !current);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [battleOutcome, params.mode]);

  const isAwaitingServer = params.mode === 'online' && onlinePhase === 'awaiting_server';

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
              isRunning={shouldRunBattleSimulation(params.mode, battleOutcome, isMenuPromptOpen)}
              playerColor={playerColor}
              playerShape={playerShape}
              playerPixelData={skin?.pixelData as number[]}
              room={params.room}
              seed={params.seed}
              isPlayer1={params.isPlayer1}
              startsAt={params.startsAt}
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
            <span className={`battle-footer__dot ${battleOutcome ? '' : 'battle-footer__dot--live'}`} />
          </div>

          {battleOutcome && (
            <div className="battle-result">
              <div className={`battle-result__card ${battleOutcome === 'win' ? 'battle-result__card--victory' : battleOutcome === 'draw' || battleOutcome === 'cancelled' ? '' : 'battle-result__card--defeat'}`}>
                <div className="battle-result__label">BATTLE RESULT</div>
                <div className="battle-result__title">
                  {getOutcomeTitle(battleOutcome)}
                </div>
                <div className="battle-result__subtitle">
                  {onlineResult
                    ? `RATE ${onlineResult.rating} (${onlineResult.ratingDelta >= 0 ? '+' : ''}${onlineResult.ratingDelta})`
                    : resultStatus || `MISSION ${battleOutcome === 'win' ? 'ACCOMPLISHED' : battleOutcome === 'draw' ? 'INCONCLUSIVE' : 'FAILED'}`}
                </div>
                <div className="battle-result__hint">
                  {isAwaitingServer
                    ? 'SERVER RESULT IS AUTHORITATIVE — EXIT LOCKED'
                    : 'PRESS ESC TO OPEN MENU RETURN PROMPT'}
                </div>
                <div className="battle-result__actions">
                  {isAwaitingServer ? (
                    <button className="neon-btn neon-btn--cyan" disabled>
                      JUDGEMENT PENDING
                    </button>
                  ) : (
                    <button className="neon-btn neon-btn--cyan" onClick={handleRetry}>
                      RETRY
                    </button>
                  )}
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
                  {battleOutcome ? 'BATTLE RESULT SCREEN WILL CLOSE.' : 'CURRENT BATTLE PROGRESS WILL BE ABANDONED.'}
                </div>
                <div className="battle-confirm__hint">ESC TO CLOSE</div>
                <div className="battle-confirm__actions">
                  <button className="neon-btn neon-btn--amber" onClick={() => setIsMenuPromptOpen(false)}>
                    {battleOutcome ? 'STAY ON RESULT' : 'CONTINUE BATTLE'}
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
