import type React from 'react';
import type { GameMeta } from '../types/game';

export type ArenaPattern =
  | 'grid'
  | 'dots'
  | 'diagonal'
  | 'rings'
  | 'lines'
  | 'crosshair'
  | 'felt'
  | 'none';

export type HudStyle = 'arcade' | 'tabletop' | 'editorial' | 'terminal' | 'minimal';

export interface GameVisualTheme {
  stageBg: string;
  arenaBg: string;
  cardBg: string;
  headerBg: string;
  accent: string;
  secondaryAccent: string;
  borderTint: string;
  pattern: ArenaPattern;
  hudStyle: HudStyle;
  angle: number;
  glowPos: string;
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [129, 140, 248];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(hex: string, factor: number, base: [number, number, number]): string {
  const [r, g, b] = hexToRgb(hex);
  const mr = Math.round(base[0] + (r - base[0]) * factor);
  const mg = Math.round(base[1] + (g - base[1]) * factor);
  const mb = Math.round(base[2] + (b - base[2]) * factor);
  return `rgb(${mr}, ${mg}, ${mb})`;
}

const GLOW_POSITIONS = [
  '18% 18%',
  '82% 20%',
  '50% 10%',
  '20% 82%',
  '84% 78%',
  '50% 88%',
  '12% 50%',
  '88% 50%',
];

const PATTERNS_BY_ENGINE: Record<string, ArenaPattern[]> = {
  snake: ['grid', 'dots', 'lines'],
  paddle: ['lines', 'grid', 'diagonal'],
  flight: ['diagonal', 'rings', 'dots'],
  reflex: ['crosshair', 'rings', 'dots'],
  grid_puzzle: ['grid', 'dots'],
  board: ['felt', 'grid', 'dots'],
  memory: ['rings', 'dots', 'diagonal'],
  word: ['lines', 'dots', 'none'],
  math: ['grid', 'lines', 'dots'],
  cards: ['felt', 'diagonal', 'rings'],
  physics: ['rings', 'crosshair', 'diagonal'],
  brain: ['grid', 'felt', 'dots'],
  rhythm: ['lines', 'diagonal', 'rings'],
  retro: ['grid', 'dots', 'lines'],
};

const SECONDARY_PALETTE = [
  '#818cf8',
  '#34d399',
  '#fbbf24',
  '#f43f5e',
  '#38bdf8',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#f472b6',
  '#60a5fa',
];

export function getGameVisualTheme(game: GameMeta): GameVisualTheme {
  const h = hashId(game.id);
  const accent = game.accent;
  const secondaryAccent = SECONDARY_PALETTE[(h + 3) % SECONDARY_PALETTE.length];

  let baseStage: [number, number, number] = [34, 30, 68];
  let baseArena: [number, number, number] = [24, 24, 54];
  let hudStyle: HudStyle = 'minimal';

  if (game.id.includes('reversi') || game.id.includes('blackjack') || game.id.includes('mancala') || game.id.includes('tripeaks') || game.id.includes('poker')) {
    baseStage = [16, 62, 52];
    baseArena = [12, 48, 42];
    hudStyle = 'tabletop';
  } else if (game.id.includes('roulette') || game.id.includes('slot') || game.id.includes('war') || game.id.includes('connect')) {
    baseStage = [68, 24, 52];
    baseArena = [48, 18, 40];
    hudStyle = 'tabletop';
  } else if (game.id.includes('binary') || game.id.includes('typing-code') || game.id.includes('trivia-tech') || game.id.includes('tron')) {
    baseStage = [14, 42, 68];
    baseArena = [10, 32, 54];
    hudStyle = 'terminal';
  } else if (game.id.includes('2048') || game.id.includes('roman') || game.id.includes('lights')) {
    baseStage = [64, 38, 22];
    baseArena = [46, 28, 18];
    hudStyle = 'editorial';
  } else if (game.category === 'word') {
    baseStage = [40, 32, 74];
    baseArena = [28, 24, 56];
    hudStyle = 'editorial';
  } else if (game.category === 'arcade' || game.category === 'reflex') {
    baseStage = [26, 36, 78];
    baseArena = [18, 26, 60];
    hudStyle = 'arcade';
  }

  const patternList = PATTERNS_BY_ENGINE[game.engine] || ['grid', 'dots'];
  const pattern = patternList[h % patternList.length];

  const [r, g, b] = hexToRgb(accent);

  return {
    stageBg: mixHex(accent, 0.2, baseStage),
    arenaBg: mixHex(accent, 0.14, baseArena),
    cardBg: mixHex(accent, 0.34, [38, 34, 78]),
    headerBg: mixHex(accent, 0.18, [30, 28, 62]),
    accent,
    secondaryAccent,
    borderTint: `rgba(${r}, ${g}, ${b}, 0.45)`,
    pattern,
    hudStyle,
    angle: 115 + (h % 130),
    glowPos: GLOW_POSITIONS[h % GLOW_POSITIONS.length],
  };
}

export function getPatternStyle(pattern: ArenaPattern, accent: string): React.CSSProperties {
  const [r, g, b] = hexToRgb(accent);
  const stroke = `rgba(${r}, ${g}, ${b}, 0.10)`;
  const subtle = `rgba(255, 255, 255, 0.04)`;

  switch (pattern) {
    case 'grid':
      return {
        backgroundImage: `linear-gradient(${stroke} 1px, transparent 1px), linear-gradient(90deg, ${stroke} 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
      };
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${stroke} 1.4px, transparent 1.4px)`,
        backgroundSize: '20px 20px',
      };
    case 'diagonal':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, transparent, transparent 14px, ${stroke} 14px, ${stroke} 15px)`,
      };
    case 'rings':
      return {
        backgroundImage: `radial-gradient(circle at 50% 50%, transparent 48px, ${stroke} 49px, transparent 50px, transparent 98px, ${subtle} 99px, transparent 100px, transparent 152px, ${stroke} 153px, transparent 154px)`,
      };
    case 'lines':
      return {
        backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 22px, ${subtle} 22px, ${subtle} 23px)`,
      };
    case 'crosshair':
      return {
        backgroundImage: `linear-gradient(${stroke} 1px, transparent 1px), linear-gradient(90deg, ${stroke} 1px, transparent 1px), radial-gradient(circle at 50% 50%, transparent 62px, ${stroke} 63px, transparent 64px)`,
        backgroundSize: '50% 50%, 50% 50%, 100% 100%',
        backgroundPosition: 'center center',
      };
    case 'felt':
      return {
        backgroundImage: `radial-gradient(circle at 50% 45%, rgba(${r}, ${g}, ${b}, 0.14), transparent 72%), repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0, rgba(255,255,255,0.015) 2px, transparent 2px, transparent 6px)`,
      };
    default:
      return {};
  }
}
