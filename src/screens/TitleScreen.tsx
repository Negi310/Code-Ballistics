import { useEffect, useState } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const TitleScreen = () => {
  const { navigate } = useNavigation();
  const [blink, setBlink] = useState(true);
  const [bootLines, setBootLines] = useState<string[]>([]);

  const bootSequence = [
    '[SYS]  Initializing CODE: BALLISTICS kernel...',
    '[SYS]  Loading combat module v0.3.7_alpha',
    '[NET]  Connecting to global relay... OK',
    '[SEC]  Secure tunnel established.',
    '[SYS]  All systems nominal.',
    '',
    '       // プログラムで戦え。',
  ];

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i < bootSequence.length) {
        const line = bootSequence[i];
        if (typeof line === 'string') {
          setBootLines(prev => [...prev, line]);
        }
        i++;
      } else {
        clearInterval(timer);
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const blinkTimer = setInterval(() => setBlink(b => !b), 500);
    return () => clearInterval(blinkTimer);
  }, []);

  const [canInteract, setCanInteract] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setCanInteract(true);
    }, 1200);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!canInteract) return;
    const handleInteraction = () => navigate('menu');
    
    // keydownからkeyupに変更することで、直前のイベントの残存や押しっぱなしによる誤発火を完全にガードします
    window.addEventListener('keyup', handleInteraction);
    return () => {
      window.removeEventListener('keyup', handleInteraction);
    };
  }, [canInteract, navigate]);

  return (
    <div 
      className="screen" 
      style={{ cursor: canInteract ? 'pointer' : 'default', justifyContent: 'center', alignItems: 'center' }}
      onClick={canInteract ? () => navigate('menu') : undefined}
    >
      <div className="bg-grid" />
      <div className="bg-vignette" />

      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
        {/* ASCII-art big title */}
        <pre style={{
          fontFamily: 'var(--font-title)',
          fontSize: 'clamp(52px, 10vw, 96px)',
          lineHeight: 1,
          color: '#00ff41',
          textShadow: '0 0 20px rgba(0,255,65,0.5), 0 0 60px rgba(0,255,65,0.15)',
          letterSpacing: 6,
          margin: 0,
          textAlign: 'center',
          userSelect: 'none',
        }}>
{`CODE:
BALLISTICS`}
        </pre>

        {/* Tagline */}
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          color: '#00a827',
          letterSpacing: 4,
          marginTop: 12,
          marginBottom: 32,
        }}>
          // プログラムで戦え。
        </div>

        {/* Boot log */}
        <div style={{
          width: 440,
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: '#00a827',
          lineHeight: 1.8,
          minHeight: 128,
          textAlign: 'left',
        }}>
          {bootLines.map((line, i) => (
            <div key={i} style={{ color: (line && typeof line === 'string' && line.includes('//')) ? '#00ff41' : '#00a827' }}>
              {line}
            </div>
          ))}
        </div>

        {/* Press any key */}
        <div style={{
          marginTop: 32,
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          letterSpacing: 4,
          color: blink ? '#00ff41' : 'transparent',
          transition: 'color 0.05s',
        }}>
          ▶ PRESS ANY KEY TO CONTINUE
        </div>
      </div>

      {/* Version */}
      <div style={{
        position: 'absolute', bottom: 16, right: 20,
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: '#004d14',
      }}>
        v0.3.7_alpha
      </div>

      {/* Top bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        padding: '6px 16px',
        borderBottom: '1px solid rgba(0,255,65,0.1)',
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: '#004d14',
        display: 'flex', justifyContent: 'space-between',
      }}>
        <span>user@terminal:~//</span>
        <span>CODE-BALLISTICS-SYSTEM v0.3.7</span>
      </div>
    </div>
  );
};

export default TitleScreen;
