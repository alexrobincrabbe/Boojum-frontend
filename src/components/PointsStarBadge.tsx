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

const PLANET_TIERS = new Set(['silver_galaxy', 'gold_galaxy', 'ruby_galaxy']);
const TRISTAR_TIERS = new Set(['silver_tristar', 'gold_tristar', 'ruby_tristar', 'mixed_tristar']);
const OUTSET_KINDS = new Set(['moon', 'sun', 'planet', 'tristar', 'orb', 'rabbit']);

type BadgeKind = 'star' | 'moon' | 'sun' | 'glitter-star' | 'planet' | 'tristar' | 'orb' | 'rabbit';

function badgeKind(tier: string): BadgeKind {
  if (tier === 'sun') return 'sun';
  if (PLANET_TIERS.has(tier)) return 'planet';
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
} as const;

const PLANET_PALETTES = {
  silver_galaxy: {
    planet: ['#ffffff', '#eceef6', '#c5cad8', '#8b91a3'],
    ring: '#f5ce45',
    ringShade: '#d4a82e',
    sheen: '#fff6c8',
  },
  gold_galaxy: {
    planet: ['#fffceb', '#ffe27a', '#e0b03a', '#a67c1a'],
    ring: '#ff5596',
    ringShade: '#d63d78',
    sheen: '#ffe4f0',
  },
  ruby_galaxy: {
    planet: ['#ffe4ee', '#ff8fb3', '#ff5596', '#c2185b'],
    ring: '#5e4cb0',
    ringShade: '#43358a',
    sheen: '#efe8ff',
  },
} as const;

const PLANET_RING_RX = 8.82;
const PLANET_RING_RY = 2.85;
const PLANET_RING_DASH = '4.4 15.1';

function planetRingPath(): string {
  return [
    'M1.2 12',
    'A10.8 3.55 0 1 0 22.8 12',
    'A10.8 3.55 0 1 0 1.2 12',
    'M5.15 12',
    'A6.85 2.15 0 1 1 18.85 12',
    'A6.85 2.15 0 1 1 5.15 12',
  ].join(' ');
}

const TRISTAR_FILLS: Record<string, [string, string, string]> = {
  silver_tristar: ['#f4f4fa', '#d5d5e4', '#f4f4fa'],
  gold_tristar: ['#ffe27a', '#f0c94a', '#ffe27a'],
  ruby_tristar: ['#fb7185', '#e11d48', '#fb7185'],
  mixed_tristar: ['#33c15b', '#f5ce45', '#ff5596'],
};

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

function PlanetBadge({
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
  const palette = PLANET_PALETTES[tier as keyof typeof PLANET_PALETTES] ?? PLANET_PALETTES.silver_galaxy;
  const planetId = `planet-${gradientId}`;
  const ringId = `planet-ring-${gradientId}`;
  const glowId = `planet-glow-${gradientId}`;
  const backClipId = `planet-back-${gradientId}`;
  const frontClipId = `planet-front-${gradientId}`;
  const ringPath = planetRingPath();
  const badgeStyle = {
    ...style,
    '--planet-ring-sheen': palette.sheen,
  } as CSSProperties;

  const ringHalf = (clipId: string) => (
    <>
      <path
        d={ringPath}
        fill={palette.ring}
        fillRule="evenodd"
        opacity="0.9"
        filter={`url(#${glowId})`}
        clipPath={`url(#${clipId})`}
      />
      <path d={ringPath} fill={`url(#${ringId})`} fillRule="evenodd" clipPath={`url(#${clipId})`} />
      <ellipse
        className="points-planet-ring-spin"
        cx="12"
        cy="12"
        rx={PLANET_RING_RX}
        ry={PLANET_RING_RY}
        fill="none"
        stroke={palette.sheen}
        strokeWidth="1.25"
        opacity="0.88"
        strokeLinecap="round"
        strokeDasharray={PLANET_RING_DASH}
        clipPath={`url(#${clipId})`}
      />
    </>
  );

  return (
    <svg
      className={className}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      style={badgeStyle}
    >
      <defs>
        <radialGradient id={planetId} cx="36%" cy="32%" r="72%">
          <stop offset="0%" stopColor={palette.planet[0]} />
          <stop offset="38%" stopColor={palette.planet[1]} />
          <stop offset="72%" stopColor={palette.planet[2]} />
          <stop offset="100%" stopColor={palette.planet[3]} />
        </radialGradient>
        <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={palette.ringShade} />
          <stop offset="45%" stopColor={palette.ring} />
          <stop offset="100%" stopColor={palette.ringShade} />
        </linearGradient>
        <filter id={glowId} x="-60%" y="-120%" width="220%" height="340%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="0" stdDeviation="0.7" floodColor={palette.ring} floodOpacity="0.95" />
          <feDropShadow dx="0" dy="0" stdDeviation="1.35" floodColor={palette.ring} floodOpacity="0.7" />
        </filter>
        <clipPath id={backClipId}>
          <rect x="0" y="0" width="24" height="12.15" />
        </clipPath>
        <clipPath id={frontClipId}>
          <rect x="0" y="11.85" width="24" height="12.15" />
        </clipPath>
      </defs>
      <g transform="rotate(-24 12 12)">
        {ringHalf(backClipId)}
      </g>
      <circle cx="12" cy="12" r="6.15" fill={`url(#${planetId})`} />
      <circle cx="10.15" cy="10.05" r="1.45" fill="#fff" opacity="0.55" />
      <g transform="rotate(-24 12 12)">
        {ringHalf(frontClipId)}
      </g>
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
      <g className="points-rabbit-float">
        <circle cx="6.15" cy="14.35" r="1.85" fill="#ffffff" />
        <ellipse cx="11.15" cy="13.55" rx="5.15" ry="3.85" fill="#ffffff" />
        <ellipse cx="8.55" cy="17.55" rx="1.55" ry="1.05" fill="#eef2fb" />
        <ellipse cx="13.35" cy="17.7" rx="1.45" ry="1.0" fill="#ffffff" />
        <ellipse cx="13.55" cy="5.15" rx="1.18" ry="3.85" transform="rotate(-14 13.55 5.15)" fill="#ffffff" />
        <ellipse cx="16.55" cy="4.75" rx="1.12" ry="4.05" transform="rotate(12 16.55 4.75)" fill="#ffffff" />
        <ellipse cx="13.6" cy="5.35" rx="0.5" ry="2.45" transform="rotate(-14 13.6 5.35)" fill="#ffd0dc" />
        <ellipse cx="16.5" cy="5.0" rx="0.48" ry="2.6" transform="rotate(12 16.5 5.0)" fill="#ffd0dc" />
        <circle cx="15.85" cy="10.15" r="3.2" fill="#ffffff" />
        <circle cx="17.05" cy="9.7" r="0.5" fill="#2a2438" />
        <circle cx="18.45" cy="10.95" r="0.4" fill="#ff8fb3" />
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
      : kind === 'planet' || kind === 'orb' || kind === 'rabbit'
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
    kind === 'moon' || kind === 'sun' || kind === 'glitter-star' || kind === 'planet' || kind === 'tristar' || kind === 'orb' || kind === 'rabbit'
      ? `points-star-badge--${kind === 'glitter-star' ? 'crimson' : kind}`
      : '',
    kind !== 'star' ? `points-star-badge--${tier}` : '',
  ].filter(Boolean).join(' ');

  let icon: ReactNode;
  if (kind === 'sun') {
    icon = <SunBadge tier={tier} iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
  } else if (kind === 'planet') {
    icon = <PlanetBadge tier={tier} iconSize={iconSize} gradientId={gradientId} className={className} style={style} />;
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
