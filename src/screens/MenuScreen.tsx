import { useState, useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';

const menuItems = [
  { label: 'Offline Play', desc: 'Tactical combat simulations against CPU bots', screen: 'offline' as const, variant: 'cyan', icon: '⚔' },
  { label: 'Online Play', desc: 'Realtime network matchmaking combat arena', screen: 'online' as const, variant: 'emerald', icon: '🌐' },
  { label: 'Editor', desc: 'Integrated IDE for custom bullet algorithms & skins', screen: 'editor' as const, variant: 'violet', icon: '✎' },
  { label: 'Shop', desc: 'Black market trading console for items & custom code', screen: 'shop' as const, variant: 'amber', icon: '🏪' },
  { label: 'Settings', desc: 'Configure system levels, bindings, and data sync', screen: 'settings' as const, variant: 'rose', icon: '⚙' },
];

const MenuScreen = () => {
  const { navigate } = useNavigation();

  // Dynamic system monitor states for realistic sci-fi console
  const [cpuLoad, setCpuLoad] = useState(34);
  const [netSpeed, setNetSpeed] = useState(45);
  const [activeNodes, setActiveNodes] = useState(8);

  useEffect(() => {
    const interval = setInterval(() => {
      setCpuLoad(prev => Math.max(12, Math.min(94, prev + Math.floor(Math.random() * 11) - 5)));
      setNetSpeed(prev => Math.max(30, Math.min(120, prev + Math.floor(Math.random() * 15) - 7)));
      if (Math.random() > 0.8) {
        setActiveNodes(prev => Math.max(6, Math.min(12, prev + (Math.random() > 0.5 ? 1 : -1))));
      }
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="screen" style={{ overflowY: 'auto' }}>
      <div className="bg-grid" />
      <div className="bg-vignette" />

      <div style={{
        zIndex: 1,
        width: '100%',
        maxWidth: 1400,
        minHeight: '85vh',
        padding: '60px 40px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 32
      }}>
        {/* Top Header Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 42,
            fontWeight: 900,
            letterSpacing: 10,
            background: 'linear-gradient(135deg, #00e5ff, #10b981)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: 6,
            textShadow: '0 0 30px rgba(0, 229, 255, 0.2)'
          }}>
            CODE: BALLISTICS
          </h1>
          <div style={{
            width: 180, height: 2,
            background: 'linear-gradient(90deg, transparent, var(--color-accent-cyan), var(--color-accent-emerald), transparent)',
          }} />
          <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)', letterSpacing: 4, marginTop: 8 }}>
            SECURE TERMINAL // V1.0.4 ACTIVE
          </div>
        </div>

        {/* 2-Column Dashboard Grid */}
        <div className="dashboard-grid" style={{ flex: 1, flexWrap: 'wrap' }}>
          
          {/* Left Column: Interactive System Monitor Panel */}
          <div className="glass-panel" style={{
            flex: '1 1 340px',
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            border: '1px solid rgba(0, 229, 255, 0.15)',
            boxShadow: '0 0 20px rgba(0, 229, 255, 0.05)'
          }}>
            <div style={{ borderBottom: '1px dashed rgba(0, 229, 255, 0.2)', paddingBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: 2, color: 'var(--color-accent-cyan)', fontWeight: 700 }}>
                SYSTEM DIAGNOSTICS
              </span>
              <span style={{ fontSize: 8, color: 'var(--color-accent-emerald)', border: '1px solid var(--color-accent-emerald)', padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>
                ONLINE
              </span>
            </div>

            {/* Radar scan visualization */}
            <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
              <div className="radar-container">
                <div className="radar-grid" />
                <div className="radar-sweep" />
                {/* Blinking green dots inside radar */}
                <div style={{ position: 'absolute', top: '35%', left: '45%', width: 4, height: 4, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981', animation: 'pulse 1.2s infinite' }} />
                <div style={{ position: 'absolute', top: '70%', left: '20%', width: 4, height: 4, borderRadius: '50%', background: '#00e5ff', boxShadow: '0 0 6px #00e5ff', animation: 'pulse 2s infinite' }} />
              </div>
            </div>

            {/* Simulated Live Meters */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* CPU Load */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>CPU CORES LOAD</span>
                  <span style={{ color: cpuLoad > 75 ? 'var(--color-accent-rose)' : 'var(--color-accent-cyan)' }}>{cpuLoad}%</span>
                </div>
                <div className="status-progress-bar">
                  <div className={`status-progress-bar__fill ${cpuLoad > 75 ? 'status-progress-bar__fill--pink' : 'status-progress-bar__fill--cyan'}`} style={{ width: `${cpuLoad}%` }} />
                </div>
              </div>

              {/* Memory Alloc */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>COMPILER MEM BUFFER</span>
                  <span style={{ color: 'var(--color-accent-emerald)' }}>64.2 MB / 256 MB</span>
                </div>
                <div className="status-progress-bar">
                  <div className="status-progress-bar__fill status-progress-bar__fill--emerald" style={{ width: '25%' }} />
                </div>
              </div>

              {/* Network Latency */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>ONLINE NODE THROTTLE</span>
                  <span style={{ color: 'var(--color-accent-amber)' }}>{netSpeed} ms</span>
                </div>
                <div className="status-progress-bar">
                  <div className="status-progress-bar__fill status-progress-bar__fill--amber" style={{ width: `${(netSpeed / 150) * 100}%` }} />
                </div>
              </div>
            </div>

            {/* Diagnostic system terminal log output */}
            <div className="debug-terminal" style={{ height: 120 }}>
              <div className="debug-terminal__line debug-terminal__line--success">[OK] Core system initialization sequence complete.</div>
              <div className="debug-terminal__line debug-terminal__line--info">[SYS] Vulkan graphics context linked (60 FPS locked)</div>
              <div className="debug-terminal__line debug-terminal__line--info">[NET] Connected to global relay array. Active Nodes: {activeNodes}</div>
              <div className="debug-terminal__line debug-terminal__line--success">[OK] Local user profile loaded. Sync status: SECURE.</div>
            </div>
          </div>

          {/* Right Column: Portal Gates (Menu Items) */}
          <div style={{
            flex: '2 1 600px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}>
            {/* Split menu items: 4 major options in 2x2 grid, Settings at bottom */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {menuItems.slice(0, 4).map((item, i) => (
                <button
                  key={item.screen}
                  className={`neon-btn neon-btn--${item.variant} stagger-item`}
                  style={{
                    animationDelay: `${i * 80}ms`,
                    minHeight: 110,
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    padding: '20px 24px',
                    textAlign: 'left',
                    gap: 6
                  }}
                  onClick={() => {
                    if (item.screen === 'offline' || item.screen === 'online') {
                      navigate('charSelect', { mode: item.screen === 'offline' ? 'offline' : 'online' });
                    } else {
                      navigate(item.screen);
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 24, textShadow: 'none' }}>{item.icon}</span>
                    <span style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                      {item.label}
                    </span>
                  </div>
                  <div style={{
                    fontSize: 11,
                    textTransform: 'none',
                    fontWeight: 'normal',
                    color: 'var(--color-text-secondary)',
                    letterSpacing: '0.5px',
                    lineHeight: 1.4,
                    opacity: 0.85
                  }}>
                    {item.desc}
                  </div>
                </button>
              ))}
            </div>

            {/* Full-width Settings Option */}
            {menuItems.slice(4).map((item, i) => (
              <button
                key={item.screen}
                className={`neon-btn neon-btn--${item.variant} stagger-item`}
                style={{
                  animationDelay: `${(i + 4) * 80}ms`,
                  minHeight: 70,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 28px',
                  textAlign: 'left'
                }}
                onClick={() => navigate(item.screen)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 22 }}>{item.icon}</span>
                  <div>
                    <span style={{ fontSize: 15, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                      {item.label}
                    </span>
                    <div style={{ fontSize: 11, textTransform: 'none', color: 'var(--color-text-secondary)', fontWeight: 'normal', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>CONFIGURE →</div>
              </button>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
};

export default MenuScreen;
