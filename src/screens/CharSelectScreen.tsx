import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { characters } from '../data/characters';
import type { Character } from '../data/characters';
import { loadPlayerState, savePlayerState } from '../data/playerState';

const ShapePreview = ({ shape, color, size = 60 }: { shape: string; color: number; size?: number }) => {
  const hex = '#' + color.toString(16).padStart(6, '0');
  const half = size / 2;
  let points = '';
  if (shape === 'triangle') {
    points = `${half},4 ${size - 4},${size - 4} 4,${size - 4}`;
  } else if (shape === 'diamond') {
    points = `${half},4 ${size - 4},${half} ${half},${size - 4} 4,${half}`;
  } else {
    // hexagon
    const r = half - 4;
    points = Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      return `${half + r * Math.cos(angle)},${half + r * Math.sin(angle)}`;
    }).join(' ');
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <polygon points={points} fill={hex} opacity={0.8}
        stroke={hex} strokeWidth={2} filter={`drop-shadow(0 0 8px ${hex})`} />
    </svg>
  );
};

const CharSelectScreen = () => {
  const { navigate, goBack, params } = useNavigation();
  const mode = params.mode || 'offline';
  const [selectedId, setSelectedId] = useState(() => loadPlayerState().selectedCharacterId);
  const [passphrase, setPassphrase] = useState('');
  const selectedChar = characters.find(c => c.id === selectedId) || characters[0];
  const playerState = loadPlayerState();

  useEffect(() => {
    const state = loadPlayerState();
    state.selectedCharacterId = selectedId;
    savePlayerState(state);
  }, [selectedId]);

  const handleStartBattle = () => {
    if (mode === 'online') {
      navigate('matching', { mode: 'online', characterId: selectedId, passphrase });
    } else {
      navigate('battle', { mode: 'offline', characterId: selectedId });
    }
  };

  return (
    <div className="screen screen--scrollable">
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <button className="back-btn" onClick={goBack}>← Back</button>

      <div style={{ zIndex: 1, width: '100%', maxWidth: 1400, padding: '72px 32px 48px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <h2 className="section-title">
          {mode === 'online' ? 'Online Battle' : 'Offline Battle'}
        </h2>

        {/* Character cards */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
          {characters.map((char: Character) => (
            <button
              key={char.id}
              className={`card ${selectedId === char.id ? 'card--selected' : ''}`}
              onClick={() => setSelectedId(char.id)}
              style={{
                cursor: 'pointer', width: 200, textAlign: 'center',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
                border: selectedId === char.id ? '1px solid var(--color-accent-cyan)' : undefined,
              }}
            >
              <ShapePreview shape={char.shape} color={char.color} />
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, letterSpacing: 2, color: 'var(--color-text-primary)' }}>
                {char.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
                {char.description}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                {char.allowedAPIs.slice(0, 3).map(api => (
                  <span key={api} className="badge">{api}</span>
                ))}
                {char.allowedAPIs.length > 3 && <span className="badge">+{char.allowedAPIs.length - 3}</span>}
              </div>
            </button>
          ))}
        </div>

        {/* Selected character detail + bullet slots */}
        <div className="glass-panel" style={{ width: '100%', padding: 24, display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
          <div style={{ flex: '1 1 200px', minWidth: 200, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <ShapePreview shape={selectedChar.shape} color={selectedChar.color} size={80} />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {selectedChar.name}
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{selectedChar.description}</div>
          </div>

          {/* 3 bullet slots */}
          <div style={{ flex: '2 1 400px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 4 }}>
              BULLET SLOTS
            </div>
            {[0, 1, 2].map(slot => {
              const config = playerState.bulletConfigs[selectedId]?.[slot];
              const preset = selectedChar.defaultBullets[slot];
              const label = config?.useDefault ? preset?.name || `Slot ${slot + 1}` : 'Custom';
              const desc = config?.useDefault ? preset?.description || '' : 'カスタムコード';
              return (
                <button
                  key={slot}
                  className="card"
                  onClick={() => navigate('bulletCustomize', { characterId: selectedId, bulletSlot: slot, mode })}
                  style={{
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16,
                    padding: '12px 16px', width: '100%', textAlign: 'left',
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.3)',
                    fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--color-accent-cyan)',
                  }}>
                    {slot + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{label}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{desc}</div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Edit →</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Online passphrase */}
        {mode === 'online' && (
          <div style={{ width: '100%', maxWidth: 400 }}>
            <label style={{ fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 2, color: 'var(--color-text-muted)', marginBottom: 8, display: 'block' }}>
              PASSPHRASE (empty = random match)
            </label>
            <input
              className="input-field"
              type="text"
              placeholder="合言葉を入力..."
              value={passphrase}
              onChange={e => setPassphrase(e.target.value)}
            />
          </div>
        )}

        {/* Start button */}
        <button className="neon-btn neon-btn--emerald" onClick={handleStartBattle} style={{ marginTop: 8 }}>
          {mode === 'online' ? '🌐 マッチング開始' : '⚔ 対戦開始'}
        </button>
      </div>
    </div>
  );
};

export default CharSelectScreen;
