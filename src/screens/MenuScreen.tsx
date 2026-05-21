import { useNavigation } from '../contexts/NavigationContext';

const menuItems = [
  { label: 'Offline Play', screen: 'offline' as const, variant: 'cyan', icon: '⚔' },
  { label: 'Online Play', screen: 'online' as const, variant: 'emerald', icon: '🌐' },
  { label: 'Editor', screen: 'editor' as const, variant: 'violet', icon: '✎' },
  { label: 'Shop', screen: 'shop' as const, variant: 'amber', icon: '🏪' },
  { label: 'Settings', screen: 'settings' as const, variant: 'rose', icon: '⚙' },
];

const MenuScreen = () => {
  const { navigate } = useNavigation();

  return (
    <div className="screen">
      <div className="bg-grid" />
      <div className="bg-vignette" />

      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, width: '100%', maxWidth: 900, padding: '0 32px' }}>
        {/* Title */}
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: 6,
          background: 'linear-gradient(135deg, #00e5ff, #10b981)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          marginBottom: 8,
        }}>
          CODE: BALLISTICS
        </h1>

        {/* Decorative line */}
        <div style={{
          width: 80, height: 1, marginBottom: 24,
          background: 'linear-gradient(90deg, transparent, var(--color-accent-cyan), transparent)',
        }} />

        {/* Menu buttons: 2-column grid for the top 4, full-width for Settings */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%' }}>
          {menuItems.slice(0, 4).map((item, i) => (
            <button
              key={item.screen}
              className={`neon-btn neon-btn--${item.variant} stagger-item`}
              style={{ animationDelay: `${i * 80}ms`, minWidth: 0, width: '100%' }}
              onClick={() => {
                if (item.screen === 'offline' || item.screen === 'online') {
                  navigate('charSelect', { mode: item.screen === 'offline' ? 'offline' : 'online' });
                } else {
                  navigate(item.screen);
                }
              }}
            >
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, width: '100%' }}>
          {menuItems.slice(4).map((item, i) => (
            <button
              key={item.screen}
              className={`neon-btn neon-btn--${item.variant} stagger-item`}
              style={{ animationDelay: `${(i + 4) * 80}ms`, minWidth: 0, width: '100%' }}
              onClick={() => {
                if (item.screen === 'offline' || item.screen === 'online') {
                  navigate('charSelect', { mode: item.screen === 'offline' ? 'offline' : 'online' });
                } else {
                  navigate(item.screen);
                }
              }}
            >
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MenuScreen;
