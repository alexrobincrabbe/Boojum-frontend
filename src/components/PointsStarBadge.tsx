import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useId, type CSSProperties, type ReactNode } from 'react';
import { POINTS_STAR_LINK } from './badgeLinks';
import './PointsStarBadge.css';

export const POINTS_STAR_COLORS: Record<string, string> = {
  white: '#f4f4f4',
  green: '#33c15b',
  yellow: '#f5ce45',
  pink: '#ff5596',
  purple: '#5e4cb0',
  crimson: '#c8102e',
};

/** Crescent used by every moon tier. Horns face up-right. */
const MOON_PATH = 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z';

/** Same path as lucide's filled Star. */
const STAR_PATH =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';

const MOON_TIERS = new Set(['silver', 'gold', 'red', 'violet']);
const SHINY_MOON_TIERS = new Set(['silver', 'gold']);

type MoonStop = { offset: string; color: string };

const MOON_FILLS: Record<string, { stops: MoonStop[] }> = {
  silver: {
    stops: [
      { offset: '0%', color: '#ffffff' },
      { offset: '18%', color: '#f4f4fa' },
      { offset: '42%', color: '#c8c8d8' },
      { offset: '68%', color: '#ececf4' },
      { offset: '100%', color: '#8a8a9c' },
    ],
  },
  gold: {
    stops: [
      { offset: '0%', color: '#fffceb' },
      { offset: '18%', color: '#ffe27a' },
      { offset: '42%', color: '#d4a82e' },
      { offset: '68%', color: '#fff0a8' },
      { offset: '100%', color: '#a67c1a' },
    ],
  },
  red: {
    stops: [
      { offset: '0%', color: '#ffd0da' },
      { offset: '24%', color: '#ff4d6a' },
      { offset: '58%', color: '#e11d48' },
      { offset: '100%', color: '#9f1239' },
    ],
  },
  violet: {
    stops: [
      { offset: '0%', color: '#faf5ff' },
      { offset: '30%', color: '#d8b4fe' },
      { offset: '64%', color: '#8b5cf6' },
      { offset: '100%', color: '#5e4cb0' },
    ],
  },
};

const MOON_SPARKLES = [
  { x: 8.1, y: 9.2, scale: 1.15, delay: '0s' },
  { x: 6.2, y: 13.6, scale: 0.85, delay: '0.45s' },
  { x: 10.4, y: 16.4, scale: 1.25, delay: '0.9s' },
  { x: 11.7, y: 11.6, scale: 0.7, delay: '1.35s' },
  { x: 7.6, y: 17.2, scale: 0.62, delay: '0.2s' },
];

/** Pointy-top hexagon vertices centered at origin, radius r. */
function hexPath(r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const HEX_R = 1.85;
const HEX_PATH = hexPath(HEX_R);
/** Flat-to-flat width / vertical row pitch for a pointy-top hex grid. */
const HEX_W = HEX_R * Math.sqrt(3);
const HEX_H = HEX_R * 1.5;

/** Seeded PRNG so the mix is random-looking but identical every render. */
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_HEXES: Array<{ x: number; y: number; tone: 0 | 1; delay: string }> = (() => {
  const positions: Array<{ x: number; y: number; row: number; col: number }> = [];
  for (let row = -1; row < 10; row += 1) {
    const y = 2.2 + row * HEX_H;
    const xOffset = row % 2 === 0 ? 0 : HEX_W / 2;
    for (let col = -1; col < 10; col += 1) {
      const x = 1.6 + xOffset + col * HEX_W;
      if (x < -1 || x > 25 || y < -1 || y > 25) continue;
      positions.push({ x, y, row, col });
    }
  }

  const rand = mulberry32(0xa5f00d);
  const order = positions.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  // Color in random order; bias against matching already-colored neighbors.
  const tones = new Map<string, 0 | 1>();
  const keyOf = (row: number, col: number) => `${row},${col}`;
  const neighborOffsets = (row: number): Array<[number, number]> => (
    row % 2 === 0
      ? [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]
      : [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]]
  );

  for (const index of order) {
    const { row, col } = positions[index];
    let dark = 0;
    let light = 0;
    for (const [dr, dc] of neighborOffsets(row)) {
      const tone = tones.get(keyOf(row + dr, col + dc));
      if (tone === 0) dark += 1;
      if (tone === 1) light += 1;
    }
    let tone: 0 | 1;
    if (dark === light) {
      tone = rand() < 0.5 ? 0 : 1;
    } else if (dark > light) {
      // Prefer light, with a little noise so it doesn't become a checkerboard.
      tone = rand() < 0.78 ? 1 : 0;
    } else {
      tone = rand() < 0.78 ? 0 : 1;
    }
    tones.set(keyOf(row, col), tone);
  }

  return positions.map((pos) => ({
    x: pos.x,
    y: pos.y,
    tone: tones.get(`${pos.row},${pos.col}`) ?? 0,
    delay: `${(rand() * 1.6).toFixed(2)}s`,
  }));
})();

const HEX_TONES = {
  dark: '#7f1d1d',
  light: '#fb7185',
} as const;

export type PointsTier = keyof typeof POINTS_STAR_COLORS | string;

interface PointsStarBadgeProps {
  tier?: PointsTier | null;
  size?: number;
  linkable?: boolean;
  children: ReactNode;
}

const GALAXY_TIERS = new Set(['silver_galaxy', 'gold_galaxy', 'ruby_galaxy']);
const TRISTAR_TIERS = new Set(['silver_tristar', 'gold_tristar', 'ruby_tristar', 'mixed_tristar']);
const OUTSET_KINDS = new Set(['moon', 'sun', 'galaxy', 'tristar', 'orb', 'rabbit']);

type BadgeKind = 'star' | 'moon' | 'sun' | 'glitter-star' | 'galaxy' | 'tristar' | 'orb' | 'rabbit';

function badgeKind(tier: string): BadgeKind {
  if (tier === 'sun' || tier === 'ruby_sun') return 'sun';
  if (GALAXY_TIERS.has(tier)) return 'galaxy';
  if (TRISTAR_TIERS.has(tier)) return 'tristar';
  if (tier === 'gold_orb') return 'orb';
  if (tier === 'white_rabbit') return 'rabbit';
  if (MOON_TIERS.has(tier)) return 'moon';
  if (tier === 'crimson') return 'glitter-star';
  return 'star';
}

const SUN_PALETTES = {
  sun: {
    disk: ['#fffef8', '#ffe27a', '#f6c445', '#e09412'],
    ray: ['#fff6d0', '#f0b429'],
    aura: 'points-badge-aura--sun',
  },
  ruby_sun: {
    disk: ['#fff5f7', '#ffb3c1', '#f43f5e', '#9f1239'],
    ray: ['#fecdd3', '#e11d48'],
    aura: 'points-badge-aura--ruby-sun',
  },
} as const;

const GALAXY_PALETTES = {
  silver_galaxy: {
    disk: '#1b2233',
    haze: '#dbe4f5',
    arm: '#f4f7ff',
    armAlt: '#9aa8c7',
    core: ['#ffffff', '#d7deee', '#8b97b3'],
    spark: '#ffffff',
  },
  gold_galaxy: {
    disk: '#3a2a08',
    haze: '#ffe7a3',
    arm: '#fff4c8',
    armAlt: '#e0b03a',
    core: ['#fffef6', '#ffe27a', '#d4a017'],
    spark: '#fff6d0',
  },
  ruby_galaxy: {
    disk: '#3a0d18',
    haze: '#ffb3c4',
    arm: '#ffd0da',
    armAlt: '#e11d48',
    core: ['#fff1f4', '#fb7185', '#9f1239'],
    spark: '#ffe4ea',
  },
} as const;

const TRISTAR_FILLS: Record<string, [string, string, string]> = {
  silver_tristar: ['#f4f4fa', '#d5d5e4', '#f4f4fa'],
  gold_tristar: ['#ffe27a', '#f0c94a', '#ffe27a'],
  ruby_tristar: ['#fb7185', '#e11d48', '#fb7185'],
  mixed_tristar: ['#33c15b', '#f5ce45', '#ff5596'],
};

function galaxySpiral(phase: number, turns = 1.15, startR = 1.6, endR = 8.6, steps = 26): string {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = phase + t * turns * Math.PI * 2;
    const radius = startR + (endR - startR) * t;
    pts.push(`${(12 + Math.cos(angle) * radius).toFixed(2)},${(12 + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M${pts.join('L')}`;
}

function Sparkle({ x, y, scale, delay }: { x: number; y: number; scale: number; delay: string }) {
  return (
    <path
      className="points-moon-sparkle"
      style={{ animationDelay: delay }}
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0 -1.15 L0.32 -0.32 L1.15 0 L0.32 0.32 L0 1.15 L-0.32 0.32 L-1.15 0 L-0.32 -0.32 Z"
      fill="#fff8e8"
    />
  );
}

function GlitterLayer({
  maskId,
  sheenId,
  path,
  sparkles,
}: {
  maskId: string;
  sheenId: string;
  path: string;
  sparkles: Array<{ x: number; y: number; scale: number; delay: string }>;
}) {
  return (
    <>
      <defs>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#ffe7ea" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="24" height="24" fill="#000" />
          <path d={path} fill="#fff" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <g className="points-glitter-sheen">
          <rect x="-8" y="-2" width="6" height="28" fill={`url(#${sheenId})`} />
        </g>
      </g>
      {sparkles.map((sparkle) => (
        <Sparkle key={`${sparkle.x}-${sparkle.y}`} {...sparkle} />
      ))}
    </>
  );
}

function ShinySheen({
  maskId,
  sheenId,
  path,
  accent,
}: {
  maskId: string;
  sheenId: string;
  path: string;
  accent: string;
}) {
  return (
    <>
      <defs>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="46%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="54%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="62%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="24" height="24" fill="#000" />
          <path d={path} fill="#fff" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <g className="points-shiny-sheen">
          <rect x="-14" y="-4" width="10" height="32" fill={`url(#${sheenId})`} />
        </g>
      </g>
      <path
        d="M7.4 7.9c1.35-1.7 3.2-2.55 4.7-2.35"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.72"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="9.1" cy="11.2" r="0.55" fill="#fff" opacity="0.85" />
      <circle cx="11.8" cy="15.4" r="0.35" fill="#fff" opacity="0.7" />
    </>
  );
}

function MoonBadge({
  tier,
  iconSize,
  gradientId,
  className,
  style,
}: {
  tier: string;
  iconSize: number;
  gradientId: string;
  className: string;
  style: CSSProperties;
}) {
  const spec = MOON_FILLS[tier] ?? MOON_FILLS.silver;
  const fillId = `moon-fill-${gradientId}`;
  const maskId = `moon-mask-${gradientId}`;
  const sheenId = `moon-sheen-${gradientId}`;
  const glitter = tier === 'red';
  const shiny = SHINY_MOON_TIERS.has(tier);

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <linearGradient id={fillId} x1="12%" y1="0%" x2="92%" y2="100%">
          {spec.stops.map((stop) => (
            <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
          ))}
        </linearGradient>
      </defs>
      {tier === 'violet' && (
        <path className="points-badge-aura points-badge-aura--violet" d={MOON_PATH} />
      )}
      <path d={MOON_PATH} fill={`url(#${fillId})`} />
      {shiny && (
        <ShinySheen
          maskId={maskId}
          sheenId={sheenId}
          path={MOON_PATH}
          accent={tier === 'gold' ? '#ffe08a' : '#e8e8f8'}
        />
      )}
      {glitter && (
        <>
          <GlitterLayer maskId={maskId} sheenId={sheenId} path={MOON_PATH} sparkles={MOON_SPARKLES} />
          <circle cx="9.4" cy="12.4" r="0.55" fill="#fff" opacity="0.95" />
          <circle cx="6.8" cy="15.8" r="0.38" fill="#ffe08a" opacity="0.9" />
        </>
      )}
    </svg>
  );
}

function CrimsonStarBadge({
  iconSize,
  gradientId,
  className,
  style,
}: {
  iconSize: number;
  gradientId: string;
  className: string;
  style: CSSProperties;
}) {
  const fillId = `crimson-fill-${gradientId}`;
  const maskId = `crimson-mask-${gradientId}`;

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <radialGradient id={fillId} cx="40%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#e11d48" />
          <stop offset="55%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <mask id={maskId}>
          <rect width="24" height="24" fill="#000" />
          <path d={STAR_PATH} fill="#fff" />
        </mask>
      </defs>
      <path d={STAR_PATH} fill={`url(#${fillId})`} />
      <g mask={`url(#${maskId})`} className="points-hex-mosaic">
        {STAR_HEXES.map((hex) => (
          <path
            key={`${hex.x}-${hex.y}`}
            className={`points-hex-tile points-hex-tile--${hex.tone === 0 ? 'dark' : 'light'}`}
            style={{ animationDelay: hex.delay }}
            transform={`translate(${hex.x} ${hex.y})`}
            d={HEX_PATH}
            fill={hex.tone === 0 ? HEX_TONES.dark : HEX_TONES.light}
          />
        ))}
      </g>
    </svg>
  );
}

function SunBadge({
  tier,
  iconSize,
  gradientId,
  className,
  style,
}: {
  tier: string;
  iconSize: number;
  gradientId: string;
  className: string;
  style: CSSProperties;
}) {
  const palette = SUN_PALETTES[tier as keyof typeof SUN_PALETTES] ?? SUN_PALETTES.sun;
  const diskId = `sun-disk-${gradientId}`;
  const rayId = `sun-ray-${gradientId}`;

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <radialGradient id={diskId} cx="38%" cy="34%" r="72%">
          <stop offset="0%" stopColor={palette.disk[0]} />
          <stop offset="28%" stopColor={palette.disk[1]} />
          <stop offset="64%" stopColor={palette.disk[2]} />
          <stop offset="100%" stopColor={palette.disk[3]} />
        </radialGradient>
        <linearGradient id={rayId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.ray[0]} />
          <stop offset="100%" stopColor={palette.ray[1]} />
        </linearGradient>
      </defs>
      <circle className={`points-badge-aura ${palette.aura}`} cx="12" cy="12" r="7.4" />
      <g className="points-sun-rays" fill={`url(#${rayId})`}>
        {Array.from({ length: 8 }, (_, index) => (
          <rect
            key={index}
            x="11.05"
            y="1.05"
            width="1.9"
            height="4.45"
            rx="0.95"
            transform={`rotate(${index * 45} 12 12)`}
          />
        ))}
      </g>
      <circle cx="12" cy="12" r="4.9" fill={`url(#${diskId})`} />
      <circle cx="10.45" cy="10.5" r="1.55" fill="#fff" opacity="0.82" />
    </svg>
  );
}

function GalaxyBadge({
  tier,
  iconSize,
  gradientId,
  className,
  style,
}: {
  tier: string;
  iconSize: number;
  gradientId: string;
  className: string;
  style: CSSProperties;
}) {
  const palette = GALAXY_PALETTES[tier as keyof typeof GALAXY_PALETTES] ?? GALAXY_PALETTES.silver_galaxy;
  const coreId = `galaxy-core-${gradientId}`;
  const hazeId = `galaxy-haze-${gradientId}`;

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <radialGradient id={hazeId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.haze} stopOpacity="0.95" />
          <stop offset="70%" stopColor={palette.armAlt} stopOpacity="0.35" />
          <stop offset="100%" stopColor={palette.armAlt} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={coreId} cx="42%" cy="40%" r="70%">
          <stop offset="0%" stopColor={palette.core[0]} />
          <stop offset="55%" stopColor={palette.core[1]} />
          <stop offset="100%" stopColor={palette.core[2]} />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10.4" fill={palette.disk} />
      <circle cx="12" cy="12" r="10.4" fill={`url(#${hazeId})`} opacity="0.45" />
      <g className="points-galaxy-spin">
        <path
          d={galaxySpiral(0.2)}
          fill="none"
          stroke={palette.arm}
          strokeWidth="2.55"
          strokeLinecap="round"
        />
        <path
          d={galaxySpiral(0.2 + Math.PI)}
          fill="none"
          stroke={palette.armAlt}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="19.4" cy="8.1" r="0.55" fill={palette.spark} />
        <circle cx="5.2" cy="15.6" r="0.48" fill={palette.arm} />
        <circle cx="16.6" cy="18.1" r="0.4" fill={palette.spark} />
        <circle cx="7.4" cy="6.8" r="0.36" fill={palette.spark} />
      </g>
      <circle cx="12" cy="12" r="2.7" fill={`url(#${coreId})`} />
    </svg>
  );
}

function TristarBadge({
  tier,
  iconSize,
  className,
  style,
}: {
  tier: string;
  iconSize: number;
  className: string;
  style: CSSProperties;
}) {
  const fills = TRISTAR_FILLS[tier] ?? TRISTAR_FILLS.silver_tristar;
  const stars = [
    { x: 12, y: 5.5, fill: fills[0] },
    { x: 5.7, y: 16.6, fill: fills[1] },
    { x: 18.3, y: 16.6, fill: fills[2] },
  ];

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <g className="points-tristar-spin">
        {stars.map((star) => (
          <path
            key={`${star.x}-${star.y}`}
            d={STAR_PATH}
            fill={star.fill}
            transform={`translate(${star.x} ${star.y}) scale(0.50) translate(-12 -12)`}
          />
        ))}
      </g>
    </svg>
  );
}

function RabbitBadge({
  iconSize,
  className,
  style,
}: {
  iconSize: number;
  className: string;
  style: CSSProperties;
}) {
  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <circle className="points-badge-aura points-badge-aura--orb" cx="12" cy="12" r="8.4" />
      <g className="points-rabbit-run">
        <ellipse cx="4.55" cy="12.15" rx="1.95" ry="1.8" fill="#ffffff" />
        <path
          d="M6.6 14.9c-2.4.2-4.6-.4-5.5-1.6.8 1.8 3.1 2.8 5.3 2.3 1.2-.3 2-.1 2.4.8-.4-1.3-1.1-1.7-2.2-1.5z"
          fill="#eef2fb"
        />
        <path
          d="M8.4 15.4c-.3 1.9-.2 3.6-1.3 4.6 1.7.4 3.2-.9 3.4-2.8.1-1.2-.5-2.2-1.4-2.6z"
          fill="#ffffff"
        />
        <ellipse cx="11.1" cy="13.05" rx="5.55" ry="3.35" transform="rotate(-20 11.1 13.05)" fill="#ffffff" />
        <path
          d="M14.7 14.2c2.1.2 3.9 1.5 4.2 3.1-1.4.6-3.2-.2-4.3-1.6-.6-.8-.5-1.5.1-1.5z"
          fill="#eef2fb"
        />
        <path
          d="M15.5 15.3c1.3 1.4 1.8 3.2 1 4.4-1.2.3-2.6-1.3-2.9-3 .7-.4 1.4-.9 1.9-1.4z"
          fill="#ffffff"
        />
        <ellipse cx="12.55" cy="4.05" rx="1.28" ry="4.15" transform="rotate(-34 12.55 4.05)" fill="#ffffff" />
        <ellipse cx="15.35" cy="3.55" rx="1.18" ry="4.35" transform="rotate(-8 15.35 3.55)" fill="#ffffff" />
        <ellipse cx="12.6" cy="4.25" rx="0.55" ry="2.75" transform="rotate(-34 12.6 4.25)" fill="#ffd0dc" />
        <ellipse cx="15.35" cy="3.8" rx="0.5" ry="2.9" transform="rotate(-8 15.35 3.8)" fill="#ffd0dc" />
        <circle cx="16.85" cy="9.15" r="3.25" fill="#ffffff" />
        <circle cx="18.05" cy="8.7" r="0.52" fill="#2a2438" />
        <circle cx="19.55" cy="10.05" r="0.42" fill="#ff8fb3" />
      </g>
    </svg>
  );
}

function GoldOrbBadge({
  iconSize,
  gradientId,
  className,
  style,
}: {
  iconSize: number;
  gradientId: string;
  className: string;
  style: CSSProperties;
}) {
  const orbId = `orb-fill-${gradientId}`;
  const sparks = [0, 45, 90, 135, 180, 225, 270, 315];
  const sparkColors = ['#f5ce45', '#33c15b', '#ff5596', '#5e4cb0'];

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <radialGradient id={orbId} cx="38%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#f4f7ff" />
          <stop offset="100%" stopColor="#c5d0e6" />
        </radialGradient>
      </defs>
      <circle className="points-badge-aura points-badge-aura--orb" cx="12" cy="12" r="8.6" />
      <g className="points-orb-pulse">
        <circle cx="12" cy="12" r="6.5" fill={`url(#${orbId})`} />
        <circle cx="12" cy="12" r="6.5" fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.95" />
        <circle cx="10.1" cy="10" r="1.6" fill="#fff" opacity="0.9" />
      </g>
      <g className="points-orb-sparks">
        {sparks.map((angle, index) => (
          <path
            key={angle}
            className="points-moon-sparkle"
            transform={`rotate(${angle} 12 12) translate(12 3.15) scale(1.35)`}
            d="M0 -1.15 L0.32 -0.32 L1.15 0 L0.32 0.32 L0 1.15 L-0.32 0.32 L-1.15 0 L-0.32 -0.32 Z"
            fill={sparkColors[index % sparkColors.length]}
          />
        ))}
      </g>
    </svg>
  );
}

export function PointsStarBadge({ tier, size = 30, linkable = false, children }: PointsStarBadgeProps) {
  const gradientId = useId().replace(/:/g, '');

  if (!tier) {
    return <>{children}</>;
  }

  const kind = badgeKind(tier);
  const color = POINTS_STAR_COLORS[tier] || POINTS_STAR_COLORS.white;
  const scale =
    kind === 'sun'
      ? 0.62
      : kind === 'galaxy' || kind === 'orb' || kind === 'rabbit'
        ? 0.76
        : kind === 'tristar'
          ? 0.78
          : kind === 'moon'
            ? 0.6
            : kind === 'glitter-star'
              ? 0.5
              : 0.42;
  const iconSize = Math.max(10, Math.round(size * scale));
  const style = {
    '--points-star-color': color,
    '--points-star-size': `${iconSize}px`,
    '--points-aura-blur': `${Math.max(1.5, iconSize * 0.16)}px`,
    width: iconSize,
    height: iconSize,
  } as CSSProperties;
  const className = [
    'points-star-badge',
    kind === 'moon' || kind === 'sun' || kind === 'glitter-star' || kind === 'galaxy' || kind === 'tristar' || kind === 'orb' || kind === 'rabbit'
      ? `points-star-badge--${kind === 'glitter-star' ? 'crimson' : kind}`
      : '',
    kind !== 'star' ? `points-star-badge--${tier}` : '',
  ].filter(Boolean).join(' ');

  let icon: ReactNode;
  if (kind === 'sun') {
    icon = <SunBadge tier={tier} iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else if (kind === 'galaxy') {
    icon = <GalaxyBadge tier={tier} iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else if (kind === 'tristar') {
    icon = <TristarBadge tier={tier} iconSize={iconSize} className={className} style={style} />;
  } else if (kind === 'orb') {
    icon = <GoldOrbBadge iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else if (kind === 'rabbit') {
    icon = <RabbitBadge iconSize={iconSize} className={className} style={style} />;
  } else if (kind === 'moon') {
    icon = <MoonBadge tier={tier} iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else if (kind === 'glitter-star') {
    icon = <CrimsonStarBadge iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else {
    icon = (
      <Star
        className={className}
        size={iconSize}
        fill={color}
        stroke={color}
        aria-hidden={linkable ? undefined : true}
        style={style}
      />
    );
  }

  const wrapClass = [
    'points-star-badge-wrap',
    linkable ? 'points-star-badge-wrap--linkable' : '',
    OUTSET_KINDS.has(kind) ? 'points-star-badge-wrap--outset' : '',
  ].filter(Boolean).join(' ');

  return (
    <span className={wrapClass} data-tier={tier}>
      {children}
      {linkable ? (
        <Link to={POINTS_STAR_LINK} className="points-star-badge-link" aria-label="Points leaderboard">
          {icon}
        </Link>
      ) : (
        icon
      )}
    </span>
  );
}
