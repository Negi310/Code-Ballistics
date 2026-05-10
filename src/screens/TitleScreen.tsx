import { useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const TitleScreen = () => {
  const { navigate } = useNavigation();

  useEffect(() => {
    const handleInteraction = () => navigate('menu');

    window.addEventListener('keydown', handleInteraction);
    window.addEventListener('click', handleInteraction);

    return () => {
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('click', handleInteraction);
    };
  }, [navigate]);

  return (
    <div className="screen" style={{ cursor: 'pointer' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Floating orbs background */}
      <div style={{
        position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0
      }}>
        <div style={{
          position: 'absolute', width: 300, height: 300, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,229,255,0.08) 0%, transparent 70%)',
          top: '20%', left: '10%', animation: 'floatOrb1 8s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', width: 400, height: 400, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)',
          bottom: '10%', right: '5%', animation: 'floatOrb2 10s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', width: 200, height: 200, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16,185,129,0.06) 0%, transparent 70%)',
          top: '60%', left: '50%', animation: 'floatOrb3 12s ease-in-out infinite',
        }} />
      </div>

      {/* Logo */}
      <div style={{ zIndex: 1, textAlign: 'center' }}>
        {/* Subtitle */}
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 14,
          letterSpacing: 6,
          color: 'var(--color-accent-cyan)',
          marginBottom: 12,
          opacity: 0.7,
        }}>
          {'< INITIALIZE />'}
        </div>

        {/* Main title */}
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(36px, 8vw, 72px)',
          fontWeight: 900,
          letterSpacing: 8,
          lineHeight: 1.1,
          background: 'linear-gradient(135deg, #00e5ff 0%, #10b981 50%, #8b5cf6 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          textShadow: 'none',
          filter: 'drop-shadow(0 0 30px rgba(0, 229, 255, 0.3))',
          marginBottom: 8,
        }}>
          CODE:
          <br />
          BALLISTICS
        </h1>

        {/* Decorative line */}
        <div style={{
          width: 120, height: 2, margin: '24px auto',
          background: 'linear-gradient(90deg, transparent, var(--color-accent-cyan), transparent)',
        }} />

        {/* Press any key */}
        <div className="pulse" style={{
          fontFamily: 'var(--font-display)',
          fontSize: 14,
          letterSpacing: 4,
          color: 'var(--color-text-secondary)',
          marginTop: 48,
        }}>
          PRESS ANY KEY
        </div>
      </div>

      {/* Version */}
      <div style={{
        position: 'absolute', bottom: 24, right: 24,
        fontFamily: 'var(--font-mono)', fontSize: 11,
        color: 'var(--color-text-muted)',
      }}>
        v0.1.0-alpha
      </div>

      <style>{`
        @keyframes floatOrb1 {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(30px, -40px); }
        }
        @keyframes floatOrb2 {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(-40px, 30px); }
        }
        @keyframes floatOrb3 {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(20px, -30px); }
        }
      `}</style>
    </div>
  );
};

export default TitleScreen;
