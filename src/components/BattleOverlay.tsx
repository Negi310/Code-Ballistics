interface BattleSlotSummary {
  key: string;
  label: string;
  detail: string;
  locked: boolean;
  selected: boolean;
}

interface BattleOverlayProps {
  player: {
    name: string;
    subtitle: string;
    hp: number;
    charge: number;
    cost: number;
    slotCosts: number[];
    unlockedSlots: number;
    selectedSlot: number;
    slots: BattleSlotSummary[];
  };
  enemy: {
    name: string;
    subtitle: string;
    hp: number;
    charge: number;
    cost: number;
    slotCosts: number[];
    unlockedSlots: number;
    selectedSlot: number;
    slots: BattleSlotSummary[];
  };
}

type HudPalette = {
  accent: string;
  accentSoft: string;
  accentStrong: string;
  ringGlow: string;
  sectorFills: [string, string, string];
};

const PLAYER_PALETTE: HudPalette = {
  accent: '#18e4ff',
  accentSoft: 'rgba(24, 228, 255, 0.2)',
  accentStrong: '#9ef7ff',
  ringGlow: 'rgba(24, 228, 255, 0.34)',
  sectorFills: ['rgba(34, 205, 255, 0.18)', 'rgba(208, 90, 255, 0.18)', 'rgba(255, 193, 44, 0.18)'],
};

const ENEMY_PALETTE: HudPalette = {
  accent: '#ff3e4d',
  accentSoft: 'rgba(255, 62, 77, 0.2)',
  accentStrong: '#ff98a1',
  ringGlow: 'rgba(255, 62, 77, 0.34)',
  sectorFills: ['rgba(34, 205, 255, 0.16)', 'rgba(208, 90, 255, 0.16)', 'rgba(255, 193, 44, 0.16)'],
};

const SECTOR_COLORS = ['#18e4ff', '#f15bff', '#ffc72c'];
const REQUIRED_RESOURCES = [0, 1, 2];
const SLOT_ORDER = [0, 1, 2];

const polarToCartesian = (cx: number, cy: number, radius: number, angleDeg: number) => {
  const angleRad = (angleDeg - 90) * Math.PI / 180.0;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
};

const describeSector = (cx: number, cy: number, radius: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
};

const describeArc = (cx: number, cy: number, radius: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
};

const renderIcon = (
  slotIndex: number,
  color: string,
  active: boolean,
  locked: boolean,
) => {
  const stroke = locked ? 'rgba(255,255,255,0.18)' : color;
  const opacity = locked ? 0.3 : active ? 1 : 0.76;
  const common = {
    stroke,
    strokeWidth: 3,
    fill: 'none',
    opacity,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  if (slotIndex === 0) {
    return (
      <g>
        <circle cx="0" cy="0" r="16" {...common} />
        <circle cx="0" cy="0" r="6" {...common} />
        <circle cx="0" cy="0" r="1.8" fill={stroke} opacity={opacity} />
      </g>
    );
  }

  if (slotIndex === 1) {
    return (
      <g>
        <path d="M 0 -18 L 5 -5 L 0 8 L -5 -5 Z" {...common} />
        <path d="M -15 0 L -9 -6 L -9 6 Z" {...common} />
        <path d="M 15 0 L 9 -6 L 9 6 Z" {...common} />
      </g>
    );
  }

  return (
    <g>
      <path d="M -8 -16 L 0 -8 L -8 0 L 0 8 L -8 16" {...common} />
      <path d="M 8 -16 L 0 -8 L 8 0 L 0 8 L 8 16" {...common} />
    </g>
  );
};

const getChargeCompletion = (charge: number, cost: number) => {
  const maxCharge = Math.max(1, 30 + cost * 2);
  return charge <= 0 ? 1 : Math.max(0.04, (maxCharge - charge) / maxCharge);
};

const getHpCompletion = (hp: number) => Math.max(0, Math.min(1, hp / 100));
const getCostUnits = (slotCosts: number[]) => slotCosts.map((cost) => Math.max(1, Math.min(6, Math.ceil(Math.max(1, cost) / 3))));

const buildSectorLayout = (slotCosts: number[]) => {
  const units = getCostUnits(slotCosts);
  const orderedUnits = SLOT_ORDER.map((slotIndex) => ({
    slotIndex,
    required: REQUIRED_RESOURCES[slotIndex],
    units: units[slotIndex] ?? 1,
  }));
  const totalUnits = orderedUnits.reduce((sum, item) => sum + item.units, 0);
  const totalAngle = 360;
  let cursor = -90;

  return orderedUnits.map((item) => {
    const span = totalAngle * (item.units / totalUnits);
    const start = cursor;
    const end = cursor + span;
    const mid = start + span / 2;
    cursor = end;
    return { ...item, start, end, mid };
  });
};

const CircularHud = ({
  selectedSlot,
  unlockedSlots,
  charge,
  cost,
  slotCosts,
  hp,
  compact,
  palette,
}: {
  selectedSlot: number;
  unlockedSlots: number;
  charge: number;
  cost: number;
  slotCosts: number[];
  hp: number;
  compact?: boolean;
  palette: HudPalette;
}) => {
  const size = compact ? 216 : 284;
  const viewBoxSize = 200;
  const radius = 84;
  const chargeRadius = radius + 18;
  const hpRadius = radius + 26;
  const hpCircumference = 2 * Math.PI * hpRadius;
  const chargeCompletion = getChargeCompletion(charge, cost);
  const hpCompletion = getHpCompletion(hp);
  const sectorLayout = buildSectorLayout(slotCosts);
  const tickCount = Math.max(6, sectorLayout.reduce((sum, item) => sum + item.units, 0));
  const readyTicks = Math.max(0, Math.round(tickCount * chargeCompletion));
  const tickSweep = 360 / tickCount;
  const tickGap = Math.min(2.4, tickSweep * 0.2);

  return (
    <div className={`battle-wheel ${compact ? 'battle-wheel--compact' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`} className="battle-wheel__svg">
        <circle
          cx="100"
          cy="100"
          r={radius + 8}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="2"
          fill="none"
          strokeDasharray="2 6"
          opacity="0.95"
        />
        {Array.from({ length: tickCount }).map((_, tickIndex) => {
          const start = -90 + tickIndex * tickSweep + tickGap * 0.5;
          const end = -90 + (tickIndex + 1) * tickSweep - tickGap * 0.5;
          const activeTick = tickIndex < readyTicks;
          return (
            <g key={`tick-${tickIndex}`}>
              <path
                d={describeArc(100, 100, chargeRadius, start, end)}
                stroke={activeTick ? palette.accent : 'rgba(255,255,255,0.08)'}
                strokeWidth="9"
                fill="none"
                strokeLinecap="round"
                opacity={activeTick ? 0.84 : 0.52}
              />
              <path
                d={describeArc(100, 100, chargeRadius + 6, start + 0.2, end - 0.2)}
                stroke={activeTick ? palette.accentStrong : 'rgba(255,255,255,0.34)'}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                opacity={activeTick ? 1 : 0.72}
              />
            </g>
          );
        })}
        <circle
          cx="100"
          cy="100"
          r={chargeRadius - 5.5}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.5"
          fill="none"
          opacity="0.85"
        />
        <circle
          cx="100"
          cy="100"
          r={radius + 2}
          stroke={palette.accentSoft}
          strokeWidth="1.5"
          fill="none"
        />

        {sectorLayout.map((layout) => (
          <path
            key={`sector-${layout.slotIndex}`}
            d={describeSector(100, 100, radius, layout.start, layout.end)}
            fill={palette.sectorFills[layout.slotIndex]}
            stroke={`${SECTOR_COLORS[layout.slotIndex]}88`}
            strokeWidth="1.15"
          />
        ))}

        <circle
          cx="100"
          cy="100"
          r={radius - 28}
          stroke={palette.accentSoft}
          strokeWidth="1"
          fill="none"
        />

        {sectorLayout.map((layout) => {
          const unlocked = layout.slotIndex < unlockedSlots;
          const active = layout.slotIndex === selectedSlot;
          const ready = active && charge <= 0;
          const sectorColor = SECTOR_COLORS[layout.slotIndex];
          const fillColor = unlocked ? sectorColor : 'rgba(255,255,255,0.12)';
          const iconPos = polarToCartesian(100, 100, 52, layout.mid);
          const reqPos = polarToCartesian(100, 100, 26, layout.mid);
          const pipPos = polarToCartesian(100, 100, 40, layout.mid);

          return (
            <g key={layout.slotIndex} transform={`translate(${iconPos.x} ${iconPos.y})`}>
              {ready && (
                <circle
                  cx="0"
                  cy="0"
                  r="24"
                  fill={sectorColor}
                  opacity="0.08"
                />
              )}
              {renderIcon(layout.slotIndex, fillColor, ready || active, !unlocked)}
              <text
                x={reqPos.x - iconPos.x}
                y={reqPos.y - iconPos.y + 4}
                textAnchor="middle"
                className={`battle-wheel__req ${unlocked ? 'battle-wheel__req--ready' : ''}`}
                fill={unlocked ? palette.accentStrong : 'rgba(255,255,255,0.34)'}
              >
                REQ {layout.required.toString().padStart(2, '0')}
              </text>
              <g transform={`translate(${pipPos.x - iconPos.x} ${pipPos.y - iconPos.y})`}>
                {Array.from({ length: Math.max(layout.required, 1) }).map((_, reqIndex) => (
                  <rect
                    key={reqIndex}
                    x={reqIndex * 8 - ((Math.max(layout.required, 1) - 1) * 4) - 3.5}
                    y="-2.5"
                    width="7"
                    height="5"
                    rx="0.4"
                    fill={unlocked ? fillColor : 'rgba(255,255,255,0.14)'}
                    opacity={unlocked ? 0.92 : 0.45}
                  />
                ))}
              </g>
            </g>
          );
        })}

        <circle
          cx="100"
          cy="100"
          r={hpRadius}
          stroke={palette.ringGlow}
          strokeWidth="1"
          fill="none"
          strokeDasharray={`${hpCircumference * hpCompletion} ${hpCircumference}`}
          transform="rotate(-90 100 100)"
          opacity="0.9"
        />
      </svg>
    </div>
  );
};

const BattleOverlay = ({ player, enemy }: BattleOverlayProps) => {
  return (
    <div className="battle-overlay battle-overlay--image">
      <div className="battle-overlay__cluster battle-overlay__cluster--enemy">
        <CircularHud
          selectedSlot={enemy.selectedSlot}
          unlockedSlots={enemy.unlockedSlots}
          charge={enemy.charge}
          cost={enemy.cost}
          slotCosts={enemy.slotCosts}
          hp={enemy.hp}
          compact
          palette={ENEMY_PALETTE}
        />
      </div>

      <div className="battle-overlay__cluster battle-overlay__cluster--player">
        <CircularHud
          selectedSlot={player.selectedSlot}
          unlockedSlots={player.unlockedSlots}
          charge={player.charge}
          cost={player.cost}
          slotCosts={player.slotCosts}
          hp={player.hp}
          palette={PLAYER_PALETTE}
        />
      </div>
    </div>
  );
};

export default BattleOverlay;
