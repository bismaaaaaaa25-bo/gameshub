import React from 'react';
import { getGameVisualTheme } from '../lib/gameThemes';
import type { GameMeta } from '../types/game';

interface GameCoverArtProps {
  game: GameMeta;
  compact?: boolean;
}

/**
 * Renders a distinct miniature interface preview tailored specifically to each
 * individual game variant so every single card in the 108-game catalog looks unique.
 */
function renderMiniScene(game: GameMeta, accent: string, alt: string): React.ReactNode {
  const v = game.config.variant;
  const id = game.id;

  // ── Snake & Tron ──
  if (game.engine === 'snake') {
    if (v === 'tron') {
      return (
        <g strokeWidth="5" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M 35 145 H 120 V 72 H 195 V 118" stroke={accent} />
          <path d="M 285 52 H 215 V 140 H 152 V 92" stroke="#34d399" />
          <circle cx="195" cy="118" r="5" fill="#fff" stroke="none" />
          <circle cx="152" cy="92" r="5" fill="#fff" stroke="none" />
        </g>
      );
    }
    if (v === 'maze') {
      return (
        <g>
          <rect x="65" y="45" width="36" height="16" rx="3" fill="#2c3347" />
          <rect x="218" y="45" width="36" height="16" rx="3" fill="#2c3347" />
          <rect x="135" y="88" width="48" height="24" rx="4" fill="#2c3347" />
          <rect x="65" y="138" width="36" height="16" rx="3" fill="#2c3347" />
          <path d="M 48 112 H 112 V 68 H 192 V 136 H 255" stroke={accent} strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="268" cy="100" r="8" fill="#fb7185" />
        </g>
      );
    }
    if (v === 'wrap') {
      return (
        <g>
          <rect x="30" y="28" width="260" height="144" rx="10" stroke="rgba(255,255,255,0.12)" strokeDasharray="6 6" fill="none" />
          <path d="M 230 96 H 296" stroke={accent} strokeWidth="10" strokeLinecap="round" />
          <path d="M 24 96 H 96 V 60 H 165" stroke={accent} strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.85" />
          <circle cx="204" cy="60" r="8" fill="#fbbf24" />
          <circle cx="165" cy="60" r="6" fill="#fff" />
        </g>
      );
    }
    if (v === 'twin') {
      return (
        <g>
          <path d="M 52 134 H 138 V 74 H 204" stroke={accent} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="204" cy="74" r="6" fill="#fff" />
          <circle cx="250" cy="64" r="10" fill="#f43f5e" />
          <circle cx="236" cy="134" r="10" fill="#fbbf24" />
        </g>
      );
    }
    if (v === 'turbo') {
      return (
        <g>
          <path d="M 38 122 L 88 122 L 116 78 L 198 78 L 222 108 L 272 108" stroke={accent} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {[55, 85, 115].map((x, i) => (
            <line key={i} x1={x} y1={148 - i * 2} x2={x + 28} y2={148 - i * 2} stroke={accent} strokeWidth="2" opacity="0.45" />
          ))}
          <circle cx="272" cy="108" r="6" fill="#fff" />
        </g>
      );
    }
    return (
      <g>
        <path d="M 62 128 H 132 V 86 H 196 V 118 H 236" stroke={accent} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="236" cy="118" r="6" fill="#fff" />
        <circle cx="262" cy="74" r="9" fill="#fb7185" />
      </g>
    );
  }

  // ── Paddle & Bricks ──
  if (game.engine === 'paddle') {
    if (v === 'breakout' || v === 'fortress' || v === 'chaos_bricks') {
      const rows = v === 'fortress' ? 4 : 3;
      const cols = v === 'chaos_bricks' ? 7 : 6;
      const bw = 236 / cols;
      const palette = [accent, '#60a5fa', '#fbbf24', '#f43f5e'];
      return (
        <g>
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              if (v === 'chaos_bricks' && (r + c) % 4 === 0) return null;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={42 + c * bw + 2}
                  y={32 + r * 20}
                  width={bw - 4}
                  height="14"
                  rx="3"
                  fill={palette[r % palette.length]}
                  opacity={v === 'fortress' && r === 0 ? 0.95 : 0.72}
                />
              );
            })
          )}
          <rect x={v === 'chaos_bricks' ? 128 : 114} y="156" width={v === 'chaos_bricks' ? 64 : 92} height="9" rx="4.5" fill="#f8fafc" />
          <circle cx="176" cy="126" r="6.5" fill="#fff" />
          <line x1="160" y1="154" x2="176" y2="126" stroke={accent} strokeDasharray="3 4" strokeWidth="1.5" opacity="0.6" />
        </g>
      );
    }
    if (v === 'squash') {
      return (
        <g>
          <rect x="278" y="24" width="12" height="152" rx="3" fill="rgba(255,255,255,0.22)" />
          <rect x="38" y="72" width="10" height="58" rx="5" fill={accent} />
          <path d="M 52 96 L 274 52 L 154 128" stroke={accent} strokeWidth="2" strokeDasharray="4 5" fill="none" opacity="0.7" />
          <circle cx="154" cy="128" r="8" fill="#fff" />
        </g>
      );
    }
    return (
      <g>
        <line x1="160" y1="24" x2="160" y2="176" stroke="rgba(255,255,255,0.16)" strokeDasharray="5 7" strokeWidth="2" />
        <rect x="40" y="64" width="10" height="62" rx="5" fill={accent} />
        <rect x="270" y="84" width="10" height="62" rx="5" fill={v === 'pong_2p' ? '#34d399' : '#94a3b8'} />
        <circle cx="182" cy="82" r="8" fill="#fff" />
        <text x="128" y="46" fill="rgba(255,255,255,0.6)" fontSize="18" fontFamily="JetBrains Mono, monospace" textAnchor="middle">3</text>
        <text x="192" y="46" fill="rgba(255,255,255,0.6)" fontSize="18" fontFamily="JetBrains Mono, monospace" textAnchor="middle">2</text>
      </g>
    );
  }

  // ── Flight & Action ──
  if (game.engine === 'flight') {
    if (v === 'flappy' || v === 'canyon') {
      const gap = v === 'canyon' ? 42 : 58;
      return (
        <g>
          <rect x="118" y="0" width="28" height={58} rx="4" fill="#252c3f" />
          <rect x="118" y={58 + gap} width="28" height="140" rx="4" fill="#252c3f" />
          <rect x="220" y="0" width="28" height={40} rx="4" fill="#252c3f" />
          <rect x="220" y={40 + gap} width="28" height="140" rx="4" fill="#252c3f" />
          <circle cx="80" cy="84" r="10" fill={accent} />
          <path d="M 42 96 Q 60 80 80 84" stroke={accent} strokeWidth="2" strokeDasharray="3 4" fill="none" opacity="0.6" />
        </g>
      );
    }
    if (v === 'tunnel') {
      return (
        <g>
          <path d="M 0 0 H 320 V 46 Q 240 24 160 54 T 0 42 Z" fill="#1f2536" />
          <path d="M 0 200 H 320 V 142 Q 240 120 160 150 T 0 140 Z" fill="#1f2536" />
          <path d="M 28 102 Q 86 64 140 96 T 212 90" stroke={accent} strokeWidth="3.5" fill="none" />
          <circle cx="212" cy="90" r="6" fill="#fff" />
        </g>
      );
    }
    if (v === 'gravity') {
      return (
        <g>
          <rect x="0" y="20" width="320" height="12" fill="#23293a" />
          <rect x="0" y="168" width="320" height="12" fill="#23293a" />
          <rect x="148" y="32" width="22" height="54" rx="4" fill="#f43f5e" />
          <rect x="234" y="118" width="22" height="50" rx="4" fill="#f43f5e" />
          <rect x="78" y="140" width="24" height="24" rx="5" fill={accent} />
          <path d="M 90 132 L 90 64" stroke={accent} strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
        </g>
      );
    }
    if (v === 'dino') {
      return (
        <g>
          <line x1="20" y1="152" x2="300" y2="152" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <rect x="84" y="88" width="24" height="34" rx="5" fill={accent} />
          <rect x="176" y="112" width="16" height="40" rx="3" fill="#f43f5e" />
          <rect x="242" y="124" width="20" height="28" rx="3" fill="#f43f5e" />
        </g>
      );
    }
    if (v === 'swarm') {
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <rect key={`${r}-${c}`} x={68 + c * 39} y={32 + r * 24} width="24" height="13" rx="3" fill="#f43f5e" opacity={0.9 - r * 0.18} />
            ))
          )}
          <line x1="160" y1="112" x2="160" y2="136" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <polygon points="160,144 146,168 174,168" fill={accent} />
        </g>
      );
    }
    if (v === 'hopper') {
      return (
        <g>
          {[32, 66, 100, 134].map((y, i) => (
            <rect key={y} x="20" y={y} width="280" height="26" fill={i % 2 === 0 ? '#181e2d' : '#131724'} />
          ))}
          <rect x="64" y="38" width="48" height="14" rx="4" fill="#818cf8" />
          <rect x="188" y="72" width="56" height="14" rx="4" fill="#f43f5e" />
          <rect x="112" y="106" width="44" height="14" rx="4" fill="#818cf8" />
          <circle cx="160" cy="147" r="9" fill="#34d399" />
        </g>
      );
    }
    return (
      <g>
        {Array.from({ length: 6 }).map((_, i) => (
          <circle
            key={i}
            cx={56 + i * 42}
            cy={38 + (i % 3) * 32}
            r={v === 'rain' ? 3 : 8}
            fill={v === 'catcher' && i % 2 === 0 ? '#34d399' : '#f43f5e'}
          />
        ))}
        <rect x="132" y="152" width="56" height="14" rx="7" fill={accent} />
      </g>
    );
  }

  // ── Reflex & Timing ──
  if (game.engine === 'reflex') {
    if (v === 'reaction') {
      return (
        <g>
          <rect x="58" y="42" width="204" height="116" rx="16" fill="rgba(52,211,153,0.18)" stroke="#34d399" strokeWidth="2" />
          <text x="160" y="108" fill="#d1fae5" fontSize="22" fontWeight="600" fontFamily="JetBrains Mono, monospace" textAnchor="middle">184 ms</text>
        </g>
      );
    }
    if (v === 'stack') {
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const w = 152 - i * 16;
            return (
              <rect key={i} x={160 - w / 2 + (i % 2) * 3} y={150 - i * 18} width={w} height="14" rx="3" fill={accent} opacity={0.45 + i * 0.1} />
            );
          })}
          <rect x="148" y="42" width="60" height="12" rx="3" fill="#fff" />
        </g>
      );
    }
    if (v === 'timing') {
      return (
        <g>
          <rect x="38" y="80" width="244" height="40" rx="10" fill="#181c28" stroke="rgba(255,255,255,0.14)" />
          <rect x="138" y="80" width="54" height="40" fill="rgba(52,211,153,0.35)" stroke="#34d399" strokeWidth="1.5" />
          <rect x="162" y="74" width="6" height="52" rx="3" fill="#fff" />
        </g>
      );
    }
    if (v === 'orbit') {
      return (
        <g>
          <circle cx="160" cy="100" r="62" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2.5" />
          <circle cx="222" cy="100" r="10" fill="none" stroke="#34d399" strokeWidth="3" />
          <circle cx="116" cy="56" r="9" fill={accent} />
        </g>
      );
    }
    if (v === 'whack') {
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={104 + c * 40}
                y={42 + r * 40}
                width="32"
                height="32"
                rx="7"
                fill={r === 1 && c === 2 ? accent : 'rgba(255,255,255,0.08)'}
              />
            ))
          )}
        </g>
      );
    }
    if (v === 'duel_2p') {
      return (
        <g>
          <rect x="32" y="42" width="120" height="116" rx="12" fill="rgba(129,140,248,0.18)" stroke="#818cf8" />
          <rect x="168" y="42" width="120" height="116" rx="12" fill="rgba(52,211,153,0.18)" stroke="#34d399" />
          <text x="92" y="108" fill="#e0e7ff" fontSize="28" fontFamily="JetBrains Mono, monospace" textAnchor="middle">19</text>
          <text x="228" y="108" fill="#d1fae5" fontSize="28" fontFamily="JetBrains Mono, monospace" textAnchor="middle">21</text>
        </g>
      );
    }
    return (
      <g>
        <circle cx="160" cy="100" r="56" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.45" />
        <circle cx="160" cy="100" r="34" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.85" />
        <circle cx="160" cy="100" r="11" fill="#fff" />
        <line x1="90" y1="100" x2="230" y2="100" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <line x1="160" y1="30" x2="160" y2="170" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      </g>
    );
  }

  // ── Grid Puzzles ──
  if (game.engine === 'grid_puzzle') {
    if (v.startsWith('2048_')) {
      const n = v === '2048_5' ? 5 : v === '2048_3' ? 3 : 4;
      const cell = 132 / n;
      const sx = 160 - (cell * n) / 2;
      const sy = 100 - (cell * n) / 2;
      const labels = ['2', '4', '8', '16', '32', '64', '256', '2048'];
      return (
        <g>
          {Array.from({ length: n * n }).map((_, i) => {
            const r = Math.floor(i / n);
            const c = i % n;
            const fill = i % 3 === 0 ? accent : i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
            return (
              <g key={i}>
                <rect x={sx + c * cell + 2} y={sy + r * cell + 2} width={cell - 4} height={cell - 4} rx="5" fill={fill} opacity={i % 3 === 0 ? 0.8 : 1} />
                {i % 3 === 0 && n <= 4 && (
                  <text x={sx + c * cell + cell / 2} y={sy + r * cell + cell / 2 + 4} fill="#090a0e" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    {labels[i % labels.length]}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      );
    }
    if (v.startsWith('lights_')) {
      const n = v === 'lights_5' ? 5 : 4;
      const s = 128 / n;
      const sx = 160 - (s * n) / 2;
      const sy = 100 - (s * n) / 2;
      return (
        <g>
          {Array.from({ length: n * n }).map((_, i) => {
            const lit = (i * 7 + 3) % 3 === 0;
            return (
              <rect
                key={i}
                x={sx + (i % n) * s + 2.5}
                y={sy + Math.floor(i / n) * s + 2.5}
                width={s - 5}
                height={s - 5}
                rx="4"
                fill={lit ? '#fbbf24' : 'rgba(255,255,255,0.07)'}
              />
            );
          })}
        </g>
      );
    }
    if (v.startsWith('mines_')) {
      return (
        <g>
          {Array.from({ length: 20 }).map((_, i) => {
            const x = 92 + (i % 5) * 28;
            const y = 44 + Math.floor(i / 5) * 28;
            const open = i === 1 || i === 6 || i === 7 || i === 12;
            return (
              <g key={i}>
                <rect x={x} y={y} width="24" height="24" rx="4" fill={open ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.16)'} />
                {i === 6 && <text x={x + 12} y={y + 16} fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">2</text>}
                {i === 8 && <text x={x + 12} y={y + 16} fill="#fbbf24" fontSize="12" textAnchor="middle">⚑</text>}
                {i === 13 && <circle cx={x + 12} cy={y + 12} r="5" fill="#f43f5e" />}
              </g>
            );
          })}
        </g>
      );
    }
    if (v === 'flood') {
      const cols = ['#818cf8', '#34d399', '#fbbf24', '#fb7185', '#38bdf8'];
      return (
        <g>
          {Array.from({ length: 25 }).map((_, i) => (
            <rect key={i} x={92 + (i % 5) * 28} y={32 + Math.floor(i / 5) * 28} width="25" height="25" rx="3" fill={cols[(i * 3 + Math.floor(i / 5)) % cols.length]} opacity="0.88" />
          ))}
        </g>
      );
    }
    if (v === 'pipes') {
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={98 + c * 44}
                y={58 + r * 36}
                width="34"
                height="9"
                rx="4.5"
                fill={r === 1 ? '#34d399' : '#64748b'}
                transform={`rotate(${(r + c) % 2 === 0 ? 0 : 90} ${115 + c * 44} ${62.5 + r * 36})`}
              />
            ))
          )}
        </g>
      );
    }
    if (v === 'nonogram') {
      const shape = [
        [0, 1, 1, 1, 0],
        [1, 0, 1, 0, 1],
        [1, 1, 1, 1, 1],
        [0, 1, 0, 1, 0],
      ];
      return (
        <g>
          {shape.map((row, r) =>
            row.map((val, c) => (
              <rect key={`${r}-${c}`} x={100 + c * 25} y={50 + r * 25} width="21" height="21" rx="3" fill={val ? accent : 'rgba(255,255,255,0.06)'} />
            ))
          )}
        </g>
      );
    }
    // Sliding tile 8 / 15
    const nums = [1, 2, 3, 4, 5, 6, 7, 0, 8];
    return (
      <g>
        {nums.map((n, i) =>
          n === 0 ? null : (
            <g key={i}>
              <rect x={102 + (i % 3) * 40} y={40 + Math.floor(i / 3) * 40} width="35" height="35" rx="6" fill="rgba(255,255,255,0.12)" stroke={accent} strokeOpacity="0.45" />
              <text x={119 + (i % 3) * 40} y={63 + Math.floor(i / 3) * 40} fill="#f8fafc" fontSize="14" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{n}</text>
            </g>
          )
        )}
      </g>
    );
  }

  // ── Board & 2-Player ──
  if (game.engine === 'board') {
    if (v.startsWith('ttt') || v.startsWith('gomoku_')) {
      return (
        <g>
          <line x1="126" y1="36" x2="126" y2="164" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <line x1="194" y1="36" x2="194" y2="164" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <line x1="68" y1="78" x2="252" y2="78" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <line x1="68" y1="122" x2="252" y2="122" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <text x="98" y="66" fill={accent} fontSize="28" fontWeight="700" textAnchor="middle">X</text>
          <text x="160" y="110" fill="#34d399" fontSize="26" fontWeight="700" textAnchor="middle">O</text>
          <text x="222" y="152" fill={accent} fontSize="28" fontWeight="700" textAnchor="middle">X</text>
        </g>
      );
    }
    if (v.startsWith('connect_')) {
      return (
        <g>
          <rect x="64" y="34" width="192" height="136" rx="12" fill="#172038" stroke="rgba(255,255,255,0.14)" />
          {[0, 1, 2, 3, 4].map((c) =>
            [0, 1, 2].map((r) => {
              const fill =
                (r === 2 && c < 4) ? '#fb7185' : (r === 1 && c === 2) || (r === 1 && c === 1) ? '#fbbf24' : '#090c14';
              return <circle key={`${r}-${c}`} cx={90 + c * 35} cy={62 + r * 38} r="12" fill={fill} />;
            })
          )}
        </g>
      );
    }
    if (v.startsWith('reversi_') || v.startsWith('checkers_')) {
      return (
        <g>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect key={`${r}-${c}`} x={96 + c * 32} y={36 + r * 32} width="32" height="32" fill={(r + c) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.28)'} />
            ))
          )}
          <circle cx="144" cy="84" r="11" fill="#f8fafc" />
          <circle cx="176" cy="84" r="11" fill="#111319" stroke="#94a3b8" />
          <circle cx="144" cy="116" r="11" fill="#111319" stroke="#94a3b8" />
          <circle cx="176" cy="116" r="11" fill={v.startsWith('checkers_') ? '#fb7185' : '#f8fafc'} />
        </g>
      );
    }
    if (v === 'mancala_2p' || v === 'nim_2p') {
      return (
        <g>
          <rect x="44" y="48" width="232" height="104" rx="22" fill="#1c2233" stroke="rgba(255,255,255,0.14)" />
          <rect x="58" y="64" width="26" height="72" rx="13" fill="rgba(0,0,0,0.35)" />
          <rect x="236" y="64" width="26" height="72" rx="13" fill="rgba(0,0,0,0.35)" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <circle cx={108 + i * 34} cy="80" r="11" fill={accent} opacity="0.65" />
              <circle cx={108 + i * 34} cy="120" r="11" fill="#34d399" opacity="0.65" />
            </g>
          ))}
        </g>
      );
    }
    return (
      <g>
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <circle key={`${r}-${c}`} cx={104 + c * 56} cy={52 + r * 48} r="5" fill="#e2e8f0" />
          ))
        )}
        <line x1="104" y1="52" x2="160" y2="52" stroke={accent} strokeWidth="4" />
        <line x1="160" y1="52" x2="160" y2="100" stroke={accent} strokeWidth="4" />
        <line x1="104" y1="100" x2="160" y2="100" stroke="#34d399" strokeWidth="4" />
        <line x1="104" y1="52" x2="104" y2="100" stroke="#34d399" strokeWidth="4" />
      </g>
    );
  }

  // ── Memory & Perception ──
  if (game.engine === 'memory') {
    if (v === 'simon' || v === 'simon_fast') {
      return (
        <g>
          <rect x="104" y="42" width="52" height="52" rx="12" fill="#34d399" opacity="0.85" />
          <rect x="164" y="42" width="52" height="52" rx="12" fill="#f43f5e" opacity="0.55" />
          <rect x="104" y="102" width="52" height="52" rx="12" fill="#fbbf24" opacity="0.55" />
          <rect x="164" y="102" width="52" height="52" rx="12" fill="#818cf8" opacity="0.8" />
        </g>
      );
    }
    if (v === 'stroop') {
      return (
        <text x="160" y="114" fill="#34d399" fontSize="42" fontWeight="700" fontFamily="Outfit, sans-serif" textAnchor="middle">
          BLUE
        </text>
      );
    }
    if (v === 'number_span') {
      return (
        <g>
          <rect x="52" y="64" width="216" height="72" rx="12" fill="rgba(255,255,255,0.06)" stroke={accent} strokeOpacity="0.45" />
          <text x="160" y="112" fill="#f8fafc" fontSize="28" letterSpacing="8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">7492</text>
        </g>
      );
    }
    if (v === 'hue') {
      return (
        <g>
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={i}
              x={88 + (i % 4) * 38}
              y={44 + Math.floor(i / 4) * 38}
              width="32"
              height="32"
              rx="6"
              fill={accent}
              opacity={i === 6 ? 1 : 0.62}
            />
          ))}
        </g>
      );
    }
    return (
      <g>
        {['◈', '◇', '◈', '●'].map((sym, i) => (
          <g key={i}>
            <rect x={60 + i * 52} y="66" width="44" height="68" rx="8" fill="rgba(255,255,255,0.08)" stroke={i === 0 || i === 2 ? accent : 'rgba(255,255,255,0.12)'} />
            <text x={82 + i * 52} y="108" fill={i === 0 || i === 2 ? accent : '#cbd5e1'} fontSize="22" textAnchor="middle">{sym}</text>
          </g>
        ))}
      </g>
    );
  }

  // ── Word & Trivia ──
  if (game.engine === 'word') {
    if (v.startsWith('wordle_')) {
      const letters = v === 'wordle_6' ? ['V', 'E', 'C', 'T', 'O', 'R'] : ['O', 'R', 'B', 'I', 'T'];
      const states = ['#34d399', '#fbbf24', '#334155', '#34d399', '#34d399', '#fbbf24'];
      const w = 36;
      const sx = 160 - (letters.length * (w + 6)) / 2;
      return (
        <g>
          {letters.map((ch, i) => (
            <g key={i}>
              <rect x={sx + i * (w + 6)} y="78" width={w} height="44" rx="7" fill={states[i]} opacity="0.88" />
              <text x={sx + i * (w + 6) + w / 2} y="106" fill="#090a0e" fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{ch}</text>
            </g>
          ))}
        </g>
      );
    }
    if (v === 'typing' || v === 'typing_code') {
      return (
        <g>
          <rect x="34" y="64" width="252" height="72" rx="10" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.12)" />
          <text x="52" y="106" fill={accent} fontSize="16" fontFamily="JetBrains Mono, monospace">
            {v === 'typing_code' ? 'const x = (a, b) =>' : 'press play now |'}
          </text>
        </g>
      );
    }
    if (v.startsWith('trivia_')) {
      return (
        <g>
          <rect x="48" y="42" width="224" height="32" rx="8" fill="rgba(255,255,255,0.08)" />
          <rect x="48" y="88" width="106" height="28" rx="6" fill={accent} opacity="0.72" />
          <rect x="166" y="88" width="106" height="28" rx="6" fill="rgba(255,255,255,0.08)" />
          <rect x="48" y="128" width="106" height="28" rx="6" fill="rgba(255,255,255,0.08)" />
          <rect x="166" y="128" width="106" height="28" rx="6" fill="rgba(255,255,255,0.08)" />
        </g>
      );
    }
    return (
      <g>
        <text x="160" y="114" fill="#f8fafc" fontSize="28" letterSpacing="10" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
          {v === 'vowel' ? 'P _ _ _ L' : 'A B _ D'}
        </text>
      </g>
    );
  }

  // ── Math & Logic ──
  if (game.engine === 'math') {
    if (v.startsWith('sudoku_')) {
      const n = v === 'sudoku_6' ? 6 : 4;
      const s = 120 / n;
      const sx = 160 - 60;
      const sy = 40;
      return (
        <g>
          {Array.from({ length: n * n }).map((_, i) => (
            <g key={i}>
              <rect x={sx + (i % n) * s + 1} y={sy + Math.floor(i / n) * s + 1} width={s - 2} height={s - 2} rx="3" fill="rgba(255,255,255,0.08)" />
              {(i + 1) % 3 === 0 && (
                <text x={sx + (i % n) * s + s / 2} y={sy + Math.floor(i / n) * s + s / 2 + 4} fill={accent} fontSize={n === 6 ? 10 : 13} fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {(i % n) + 1}
                </text>
              )}
            </g>
          ))}
        </g>
      );
    }
    const labelMap: Record<string, string> = {
      math_add: '14 + 27',
      math_mix: '18 × 3',
      math_mult: '9 × 12',
      target_sum: '∑ = 24',
      sequence: '3, 6, 9, ?',
      highlow: '↑ / ↓',
      prime: '37 ∈ P',
      binary: '10110',
      roman: 'XIV = 14',
      balance: 'x + 7 = 15',
      percent: '25% of 80',
      fraction: '½ = 2/4',
    };
    return (
      <g>
        <rect x="44" y="60" width="232" height="80" rx="14" fill="rgba(255,255,255,0.05)" stroke={accent} strokeOpacity="0.35" />
        <text x="160" y="110" fill="#f8fafc" fontSize="26" fontWeight="600" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
          {labelMap[v] || id}
        </text>
      </g>
    );
  }

  // ── Physics Arcade (10 unique) ──
  if (game.engine === 'physics') {
    if (v === 'hockey') {
      return (
        <g>
          <line x1="20" y1="100" x2="300" y2="100" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <circle cx="160" cy="100" r="30" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
          <rect x="115" y="14" width="90" height="8" rx="4" fill="#34d399" opacity="0.65" />
          <rect x="115" y="178" width="90" height="8" rx="4" fill="#f43f5e" opacity="0.65" />
          <circle cx="160" cy="48" r="15" fill="#f43f5e" />
          <circle cx="130" cy="150" r="15" fill={accent} />
          <circle cx="195" cy="96" r="10" fill="#f8fafc" />
        </g>
      );
    }
    if (v === 'lander') {
      return (
        <g>
          <path d="M 0 164 L 82 152 L 122 152 L 198 152 L 238 144 L 320 162 V 200 H 0 Z" fill="#1b2234" />
          <rect x="126" y="149" width="68" height="6" rx="2" fill="#34d399" />
          <polygon points="160,64 146,96 174,96" fill={accent} />
          <polygon points="154,96 160,122 166,96" fill="#fbbf24" />
          <line x1="146" y1="96" x2="140" y2="106" stroke="#e2e8f0" strokeWidth="2.5" />
          <line x1="174" y1="96" x2="180" y2="106" stroke="#e2e8f0" strokeWidth="2.5" />
        </g>
      );
    }
    if (v === 'colorswitch') {
      return (
        <g>
          <path d="M 160 44 A 46 46 0 0 1 206 90" stroke="#f43f5e" strokeWidth="10" fill="none" />
          <path d="M 206 90 A 46 46 0 0 1 160 136" stroke="#38bdf8" strokeWidth="10" fill="none" />
          <path d="M 160 136 A 46 46 0 0 1 114 90" stroke="#fbbf24" strokeWidth="10" fill="none" />
          <path d="M 114 90 A 46 46 0 0 1 160 44" stroke="#34d399" strokeWidth="10" fill="none" />
          <circle cx="160" cy="158" r="9" fill="#34d399" />
        </g>
      );
    }
    if (v === 'bounce') {
      return (
        <g>
          <rect x="52" y="144" width="66" height="10" rx="5" fill="#34d399" />
          <rect x="176" y="114" width="66" height="10" rx="5" fill="#34d399" />
          <rect x="92" y="76" width="66" height="10" rx="5" fill="#818cf8" />
          <path d="M 85 138 Q 145 48 206 106" stroke={accent} strokeWidth="2" strokeDasharray="4 4" fill="none" opacity="0.65" />
          <circle cx="126" cy="58" r="10" fill="#fbbf24" />
        </g>
      );
    }
    if (v === 'dropfall') {
      return (
        <g>
          <rect x="20" y="54" width="120" height="12" rx="4" fill="#334155" />
          <rect x="190" y="54" width="110" height="12" rx="4" fill="#334155" />
          <rect x="20" y="102" width="175" height="12" rx="4" fill="#334155" />
          <rect x="242" y="102" width="58" height="12" rx="4" fill="#334155" />
          <rect x="20" y="150" width="84" height="12" rx="4" fill="#334155" />
          <rect x="152" y="150" width="148" height="12" rx="4" fill="#334155" />
          <circle cx="164" cy="40" r="11" fill={accent} />
        </g>
      );
    }
    if (v === 'bubbles') {
      const cols = ['#f43f5e', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa'];
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => (
              <circle key={`${r}-${c}`} cx={72 + c * 32 + (r % 2) * 16} cy={42 + r * 26} r="13" fill={cols[(r + c) % cols.length]} opacity="0.88" />
            ))
          )}
          <line x1="160" y1="176" x2="184" y2="122" stroke="rgba(255,255,255,0.4)" strokeDasharray="4 5" strokeWidth="2" />
          <circle cx="160" cy="176" r="12" fill={accent} />
        </g>
      );
    }
    if (v === 'cannon') {
      return (
        <g>
          <rect x="0" y="168" width="320" height="32" fill="#182032" />
          <rect x="44" y="146" width="38" height="14" rx="4" fill="#e2e8f0" transform="rotate(-38 44 153)" />
          <path d="M 74 126 Q 168 24 258 152" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="5 5" fill="none" opacity="0.7" />
          <circle cx="258" cy="152" r="16" fill="#34d399" />
          <circle cx="168" cy="75" r="7" fill="#fbbf24" />
        </g>
      );
    }
    if (v === 'balloons') {
      const items = [
        { x: 86, y: 112, c: '#f43f5e', r: 19 },
        { x: 146, y: 74, c: '#818cf8', r: 22 },
        { x: 212, y: 122, c: '#34d399', r: 17 },
        { x: 248, y: 68, c: '#fbbf24', r: 18 },
      ];
      return (
        <g>
          {items.map((b, i) => (
            <g key={i}>
              <line x1={b.x} y1={b.y + b.r} x2={b.x} y2={b.y + b.r + 24} stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
              <ellipse cx={b.x} cy={b.y} rx={b.r * 0.85} ry={b.r} fill={b.c} />
            </g>
          ))}
        </g>
      );
    }
    if (v === 'slice') {
      return (
        <g>
          <path d="M 48 154 Q 158 96 274 44" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.78" />
          <circle cx="116" cy="108" r="18" fill="#34d399" />
          <circle cx="192" cy="78" r="16" fill="#fbbf24" />
          <circle cx="222" cy="138" r="15" fill="#f43f5e" />
          <text x="222" y="144" fill="#090a0e" fontSize="18" fontWeight="700" textAnchor="middle">×</text>
        </g>
      );
    }
    // pinball
    return (
      <g>
        <circle cx="106" cy="68" r="22" fill={accent} opacity="0.9" />
        <circle cx="214" cy="68" r="22" fill="#38bdf8" opacity="0.9" />
        <circle cx="160" cy="116" r="19" fill="#fbbf24" opacity="0.9" />
        <rect x="86" y="160" width="62" height="10" rx="5" fill="#e2e8f0" />
        <rect x="172" y="160" width="62" height="10" rx="5" fill="#e2e8f0" />
        <circle cx="176" cy="62" r="8" fill="#fff" />
      </g>
    );
  }

  // ── Logic & Brain (10 unique) ──
  if (game.engine === 'brain') {
    if (v === 'hanoi') {
      return (
        <g>
          {[82, 160, 238].map((x) => (
            <rect key={x} x={x - 3} y="56" width="6" height="100" rx="3" fill="rgba(255,255,255,0.22)" />
          ))}
          <rect x="44" y="154" width="232" height="10" rx="5" fill="#334155" />
          <rect x="52" y="138" width="60" height="12" rx="4" fill="#818cf8" />
          <rect x="59" y="122" width="46" height="12" rx="4" fill="#38bdf8" />
          <rect x="142" y="138" width="36" height="12" rx="4" fill="#34d399" />
          <rect x="226" y="138" width="24" height="12" rx="4" fill="#fbbf24" />
        </g>
      );
    }
    if (v === 'mastermind') {
      const rows = [
        ['#f43f5e', '#38bdf8', '#34d399', '#fbbf24'],
        ['#a78bfa', '#34d399', '#f43f5e', '#38bdf8'],
        ['#34d399', '#fbbf24', '#a78bfa', '#34d399'],
      ];
      return (
        <g>
          {rows.map((row, r) => (
            <g key={r}>
              {row.map((c, i) => (
                <circle key={i} cx={98 + i * 32} cy={58 + r * 40} r="11" fill={c} />
              ))}
              <circle cx="226" cy={54 + r * 40} r="4" fill="#34d399" />
              <circle cx="238" cy={54 + r * 40} r="4" fill={r === 2 ? '#34d399' : '#fbbf24'} />
              <circle cx="226" cy={64 + r * 40} r="4" fill="rgba(255,255,255,0.22)" />
            </g>
          ))}
        </g>
      );
    }
    if (v === 'battleship') {
      return (
        <g>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const hit = (r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 3);
              const miss = (r === 0 && c === 2) || (r === 3 && c === 0);
              return (
                <g key={`${r}-${c}`}>
                  <rect x={96 + c * 32} y={38 + r * 32} width="28" height="28" rx="5" fill={hit ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.08)'} stroke="rgba(255,255,255,0.12)" />
                  {hit && <circle cx={110 + c * 32} cy={52 + r * 32} r="6" fill="#f43f5e" />}
                  {miss && <circle cx={110 + c * 32} cy={52 + r * 32} r="3" fill="rgba(255,255,255,0.45)" />}
                </g>
              );
            })
          )}
        </g>
      );
    }
    if (v === 'flow') {
      return (
        <g>
          <path d="M 88 52 H 196 V 104 H 136 V 150" stroke="#818cf8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 232 52 V 148 H 180" stroke="#34d399" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="88" cy="52" r="10" fill="#818cf8" stroke="#fff" strokeWidth="2" />
          <circle cx="136" cy="150" r="10" fill="#818cf8" stroke="#fff" strokeWidth="2" />
          <circle cx="232" cy="52" r="10" fill="#34d399" stroke="#fff" strokeWidth="2" />
          <circle cx="180" cy="148" r="10" fill="#34d399" stroke="#fff" strokeWidth="2" />
        </g>
      );
    }
    if (v === 'maze_escape') {
      return (
        <g>
          <rect x="78" y="34" width="164" height="132" rx="8" fill="none" stroke="#334155" strokeWidth="4" />
          <path d="M 118 34 V 106 M 158 66 V 166 M 198 34 V 126 M 78 134 H 124" stroke="#334155" strokeWidth="6" strokeLinecap="square" />
          <circle cx="98" cy="54" r="9" fill={accent} />
          <rect x="210" y="136" width="20" height="20" rx="4" fill="#34d399" />
        </g>
      );
    }
    if (v === 'sokoban') {
      return (
        <g>
          {[0, 1, 2, 3, 4].map((c) => (
            <rect key={c} x={68 + c * 38} y="82" width="34" height="34" rx="5" fill="rgba(255,255,255,0.06)" />
          ))}
          <circle cx="123" cy="99" r="11" fill={accent} />
          <rect x="148" y="86" width="26" height="26" rx="4" fill="#fbbf24" />
          <rect x="226" y="88" width="22" height="22" rx="11" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="4 3" />
        </g>
      );
    }
    if (v === 'queens') {
      return (
        <g>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const q = (r === 0 && c === 1) || (r === 1 && c === 3) || (r === 2 && c === 0) || (r === 3 && c === 2);
              return (
                <g key={`${r}-${c}`}>
                  <rect x={96 + c * 32} y={36 + r * 32} width="32" height="32" fill={(r + c) % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.3)'} />
                  {q && <text x={112 + c * 32} y={59 + r * 32} fill={accent} fontSize="20" textAnchor="middle">♛</text>}
                </g>
              );
            })
          )}
        </g>
      );
    }
    if (v === 'magic_sq') {
      const vals = [8, 1, 6, 3, 5, 7, 4, 9, 2];
      return (
        <g>
          {vals.map((n, i) => (
            <g key={i}>
              <rect x={100 + (i % 3) * 40} y={40 + Math.floor(i / 3) * 40} width="36" height="36" rx="6" fill="rgba(255,255,255,0.08)" stroke={i === 2 || i === 8 ? accent : 'rgba(255,255,255,0.12)'} />
              <text x={118 + (i % 3) * 40} y={64 + Math.floor(i / 3) * 40} fill={i === 2 || i === 8 ? accent : '#f8fafc'} fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{i === 2 ? '?' : n}</text>
            </g>
          ))}
        </g>
      );
    }
    if (v === 'pattern_copy') {
      const pat = [1, 0, 1, 0, 1, 1, 0, 1, 0];
      return (
        <g>
          {pat.map((on, i) => (
            <rect key={`a-${i}`} x={56 + (i % 3) * 28} y={62 + Math.floor(i / 3) * 28} width="24" height="24" rx="4" fill={on ? '#34d399' : 'rgba(255,255,255,0.07)'} />
          ))}
          <text x="160" y="106" fill="rgba(255,255,255,0.4)" fontSize="18" textAnchor="middle">→</text>
          {pat.map((on, i) => (
            <rect key={`b-${i}`} x={182 + (i % 3) * 28} y={62 + Math.floor(i / 3) * 28} width="24" height="24" rx="4" fill={on && i !== 5 ? accent : 'rgba(255,255,255,0.07)'} />
          ))}
        </g>
      );
    }
    // knight
    return (
      <g>
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => (
            <rect key={`${r}-${c}`} x={96 + c * 32} y={36 + r * 32} width="32" height="32" fill={(r + c) % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.3)'} />
          ))
        )}
        <path d="M 112 52 L 176 84 L 144 148" stroke="#34d399" strokeWidth="3" strokeDasharray="4 4" fill="none" />
        <text x="176" y="92" fill="#f8fafc" fontSize="22" textAnchor="middle">♞</text>
      </g>
    );
  }

  // ── Rhythm, Music & Creative (10 unique) ──
  if (game.engine === 'rhythm') {
    if (v === 'piano') {
      return (
        <g>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const active = (r === 0 && c === 2) || (r === 1 && c === 0) || (r === 2 && c === 3) || (r === 3 && c === 1);
              return (
                <rect key={`${r}-${c}`} x={90 + c * 36} y={32 + r * 35} width="31" height="30" rx="5" fill={active ? (r === 3 ? accent : '#e2e8f0') : 'rgba(255,255,255,0.06)'} />
              );
            })
          )}
        </g>
      );
    }
    if (v === 'pixel_draw') {
      const px = [
        [0, 1, 1, 0],
        [1, 2, 2, 1],
        [1, 3, 3, 1],
        [0, 1, 1, 0],
      ];
      const pal = ['rgba(255,255,255,0.05)', accent, '#34d399', '#fbbf24'];
      return (
        <g>
          {px.map((row, r) =>
            row.map((c, col) => (
              <rect key={`${r}-${col}`} x={100 + col * 31} y={40 + r * 31} width="27" height="27" rx="4" fill={pal[c]} />
            ))
          )}
        </g>
      );
    }
    if (v === 'drum_pad') {
      return (
        <g>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => {
              const on = (r * 3 + c * 2) % 3 === 0;
              return (
                <rect key={`${r}-${c}`} x={68 + c * 31} y={46 + r * 29} width="26" height="23" rx="4" fill={on ? accent : 'rgba(255,255,255,0.08)'} opacity={on ? 0.9 : 1} />
              );
            })
          )}
        </g>
      );
    }
    if (v === 'drag_race') {
      return (
        <g>
          <circle cx="116" cy="60" r="13" fill="#f43f5e" />
          <circle cx="160" cy="60" r="13" fill="#f43f5e" />
          <circle cx="204" cy="60" r="13" fill="#34d399" />
          <rect x="44" y="108" width="232" height="38" rx="10" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
          <rect x="64" y="119" width="52" height="16" rx="4" fill={accent} />
          <line x1="128" y1="127" x2="210" y2="127" stroke={accent} strokeWidth="2" strokeDasharray="6 6" opacity="0.55" />
        </g>
      );
    }
    if (v === 'tug_2p') {
      return (
        <g>
          <line x1="36" y1="100" x2="284" y2="100" stroke="rgba(255,255,255,0.18)" strokeWidth="10" strokeLinecap="round" />
          <line x1="36" y1="100" x2="152" y2="100" stroke="#818cf8" strokeWidth="10" strokeLinecap="round" />
          <line x1="152" y1="100" x2="284" y2="100" stroke="#34d399" strokeWidth="10" strokeLinecap="round" />
          <circle cx="152" cy="100" r="12" fill="#fff" />
        </g>
      );
    }
    if (v === 'tank_2p') {
      return (
        <g>
          <path d="M 118 148 Q 160 98 202 148 Z" fill="#334155" />
          <rect x="48" y="128" width="44" height="22" rx="4" fill="#818cf8" />
          <rect x="228" y="128" width="44" height="22" rx="4" fill="#34d399" />
          <path d="M 88 122 Q 160 44 232 122" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="5 5" fill="none" />
          <circle cx="160" cy="83" r="6" fill="#fbbf24" />
        </g>
      );
    }
    if (v === 'color_mix') {
      return (
        <g>
          <rect x="64" y="54" width="88" height="92" rx="14" fill="#38bdf8" opacity="0.88" />
          <rect x="168" y="54" width="88" height="92" rx="14" fill={accent} opacity="0.88" />
        </g>
      );
    }
    if (v === 'ear_train') {
      return (
        <g>
          {[42, 74, 102, 68, 92, 54, 80].map((h, i) => (
            <rect key={i} x={82 + i * 24} y={100 - h / 2} width="14" height={h} rx="7" fill={i % 2 === 0 ? accent : '#34d399'} opacity="0.85" />
          ))}
        </g>
      );
    }
    // rhythm | slingshot
    return (
      <g>
        <rect x="38" y="78" width="244" height="44" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" />
        <rect x="134" y="78" width="52" height="44" fill="rgba(52,211,153,0.3)" stroke="#34d399" strokeWidth="2" />
        <rect x="155" y="70" width="10" height="60" rx="5" fill="#fff" />
      </g>
    );
  }

  // ── Retro Classics & Quick Hits (10 unique) ──
  if (game.engine === 'retro') {
    if (v === 'tetris') {
      return (
        <g>
          <rect x="116" y="138" width="20" height="20" rx="3" fill="#38bdf8" />
          <rect x="138" y="138" width="20" height="20" rx="3" fill="#38bdf8" />
          <rect x="160" y="138" width="20" height="20" rx="3" fill="#fbbf24" />
          <rect x="182" y="138" width="20" height="20" rx="3" fill="#fbbf24" />
          <rect x="138" y="116" width="20" height="20" rx="3" fill="#34d399" />
          <rect x="160" y="116" width="20" height="20" rx="3" fill="#fbbf24" />
          <rect x="138" y="54" width="20" height="20" rx="3" fill={accent} />
          <rect x="116" y="76" width="20" height="20" rx="3" fill={accent} />
          <rect x="138" y="76" width="20" height="20" rx="3" fill={accent} />
          <rect x="160" y="76" width="20" height="20" rx="3" fill={accent} />
        </g>
      );
    }
    if (v === 'pacman') {
      return (
        <g>
          <path d="M 118 100 L 146 78 A 34 34 0 1 0 146 122 Z" fill="#fbbf24" />
          {[178, 206, 234].map((x) => (
            <circle key={x} cx={x} cy="100" r="6" fill="#fef3c7" opacity="0.88" />
          ))}
          <circle cx="268" cy="100" r="14" fill="#f43f5e" />
        </g>
      );
    }
    if (v === 'crossword') {
      const ch = ['C', 'A', 'T', 'A', '', 'E', 'T', 'E', 'N'];
      return (
        <g>
          {ch.map((l, i) => (
            <g key={i}>
              <rect x={100 + (i % 3) * 40} y={40 + Math.floor(i / 3) * 40} width="36" height="36" rx="5" fill={l ? 'rgba(255,255,255,0.12)' : '#0d0f15'} stroke="rgba(255,255,255,0.14)" />
              {l && <text x={118 + (i % 3) * 40} y={64 + Math.floor(i / 3) * 40} fill={accent} fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{l}</text>}
            </g>
          ))}
        </g>
      );
    }
    if (v === 'merge_drop') {
      const vals = [
        { c: 0, y: 126, t: '2', col: '#38bdf8' },
        { c: 1, y: 126, t: '8', col: '#818cf8' },
        { c: 1, y: 90, t: '4', col: '#34d399' },
        { c: 2, y: 58, t: '4', col: accent },
        { c: 3, y: 126, t: '16', col: '#fbbf24' },
      ];
      return (
        <g>
          {vals.map((b, i) => (
            <g key={i}>
              <rect x={76 + b.c * 44} y={b.y} width="36" height="32" rx="6" fill={b.col} opacity="0.88" />
              <text x={94 + b.c * 44} y={b.y + 21} fill="#090a0e" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{b.t}</text>
            </g>
          ))}
        </g>
      );
    }
    if (v === 'exact_time') {
      return (
        <g>
          <rect x="64" y="58" width="192" height="84" rx="16" fill="rgba(255,255,255,0.06)" stroke={accent} strokeWidth="2" />
          <text x="160" y="110" fill="#f8fafc" fontSize="30" fontWeight="600" fontFamily="JetBrains Mono, monospace" textAnchor="middle">5.00s</text>
        </g>
      );
    }
    if (v === 'cups') {
      return (
        <g>
          {[82, 160, 238].map((x, i) => (
            <g key={x}>
              <path d={`M ${x - 22} 138 L ${x - 16} 76 L ${x + 16} 76 L ${x + 22} 138 Z`} fill={i === 1 ? accent : '#334155'} />
              {i === 1 && <circle cx={x} cy="150" r="8" fill="#34d399" />}
            </g>
          ))}
        </g>
      );
    }
    if (v === 'morse') {
      return (
        <g>
          <circle cx="94" cy="100" r="10" fill={accent} />
          <rect x="118" y="92" width="44" height="16" rx="8" fill="#34d399" />
          <circle cx="182" cy="100" r="10" fill={accent} />
          <circle cx="216" cy="100" r="10" fill={accent} />
        </g>
      );
    }
    if (v === 'compass') {
      return (
        <g>
          <circle cx="160" cy="100" r="50" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" />
          <polygon points="160,54 148,100 172,100" fill="#f43f5e" />
          <polygon points="160,146 148,100 172,100" fill="#94a3b8" />
          <circle cx="160" cy="100" r="5" fill="#fff" />
        </g>
      );
    }
    if (v === 'chain_react') {
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <g key={`${r}-${c}`}>
                <rect x={106 + c * 38} y={46 + r * 38} width="32" height="32" rx="6" fill="rgba(255,255,255,0.06)" />
                {(r === 1 && c === 1) && (
                  <>
                    <circle cx={116 + c * 38} cy={62 + r * 38} r="6" fill={accent} />
                    <circle cx={128 + c * 38} cy={62 + r * 38} r="6" fill={accent} />
                  </>
                )}
                {(r === 0 && c === 2) && <circle cx={122 + c * 38} cy={62 + r * 38} r="6" fill="#34d399" />}
                {(r === 2 && c === 0) && <circle cx={122 + c * 38} cy={62 + r * 38} r="6" fill="#34d399" />}
              </g>
            ))
          )}
        </g>
      );
    }
    // boggle
    const bog = ['S', 'T', 'A', 'R', 'P', 'L', 'E', 'N', 'C'];
    return (
      <g>
        {bog.map((l, i) => (
          <g key={i}>
            <rect x={104 + (i % 3) * 39} y={44 + Math.floor(i / 3) * 39} width="33" height="33" rx="6" fill={i < 4 ? `${accent}55` : 'rgba(255,255,255,0.08)'} />
            <text x={120.5 + (i % 3) * 39} y={66 + Math.floor(i / 3) * 39} fill="#f8fafc" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{l}</text>
          </g>
        ))}
      </g>
    );
  }

  // ── Cards & Dice ──
  if (v === 'pig_2p' || v === 'yahtzee') {
    return (
      <g>
        <rect x="100" y="64" width="54" height="54" rx="10" fill="#f8fafc" transform="rotate(-8 127 91)" />
        <circle cx="118" cy="82" r="4" fill="#0f172a" />
        <circle cx="136" cy="100" r="4" fill="#0f172a" />
        <rect x="168" y="72" width="54" height="54" rx="10" fill={accent} transform="rotate(9 195 99)" />
        <circle cx="195" cy="99" r="4.5" fill="#090a0e" />
      </g>
    );
  }
  if (v === 'slots') {
    return (
      <g>
        {['◆', '7', '◆'].map((s, i) => (
          <g key={i}>
            <rect x={76 + i * 60} y="60" width="48" height="80" rx="10" fill="rgba(255,255,255,0.07)" stroke={accent} strokeOpacity="0.5" />
            <text x={100 + i * 60} y="109" fill={i === 1 ? '#fbbf24' : '#e2e8f0'} fontSize="26" textAnchor="middle">{s}</text>
          </g>
        ))}
      </g>
    );
  }
  if (v === 'coin' || v === 'roulette') {
    return (
      <g>
        <circle cx="160" cy="100" r="46" fill={v === 'coin' ? 'rgba(251,191,36,0.2)' : 'rgba(244,63,94,0.2)'} stroke={v === 'coin' ? '#fbbf24' : '#f43f5e'} strokeWidth="4" />
        <circle cx="160" cy="100" r="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeDasharray="6 6" />
        <text x="160" y="108" fill="#f8fafc" fontSize="22" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{v === 'coin' ? 'H' : '21'}</text>
      </g>
    );
  }
  // Fanned cards (Blackjack, War, High-Low, Poker, Tripeaks, RPS)
  return (
    <g>
      <g transform="rotate(-12 135 110)">
        <rect x="108" y="46" width="54" height="80" rx="8" fill="#f1f5f9" />
        <text x="135" y="94" fill="#0f172a" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
          {v === 'rps' || v === 'rpsls' ? 'R' : 'A♠'}
        </text>
      </g>
      <g transform="rotate(10 185 110)">
        <rect x="154" y="48" width="54" height="80" rx="8" fill="#f8fafc" stroke={alt} strokeWidth="2" />
        <text x="181" y="96" fill="#e11d48" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
          {v === 'rps' || v === 'rpsls' ? 'P' : 'K♥'}
        </text>
      </g>
    </g>
  );
}

export const GameCoverArt: React.FC<GameCoverArtProps> = ({ game, compact = false }) => {
  const theme = getGameVisualTheme(game);

  return (
    <div
      className={`relative overflow-hidden select-none ${compact ? 'h-11 w-11 rounded-lg shrink-0 shadow-sm' : 'aspect-[16/10] w-full'}`}
      style={{
        background: `radial-gradient(ellipse at ${theme.glowPos}, ${theme.accent}70, transparent 62%), radial-gradient(ellipse at 90% 90%, ${theme.secondaryAccent}4a, transparent 58%), linear-gradient(${theme.angle}deg, ${theme.cardBg}, ${theme.stageBg})`,
      }}
      aria-hidden="true"
    >
      {/* Subtle unique mini-game interface SVG */}
      <svg
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
        viewBox="0 0 320 200"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {renderMiniScene(game, theme.accent, theme.secondaryAccent)}
      </svg>

      {/* Soft vibrant bottom gleam */}
      {!compact && (
        <div
          className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/20 to-transparent"
          aria-hidden="true"
        />
      )}

      {/* Bright accent sweep on hover */}
      {!compact && (
        <div
          className="absolute inset-x-0 bottom-0 h-[2.5px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: `linear-gradient(90deg, ${theme.accent}, ${theme.secondaryAccent})` }}
        />
      )}
    </div>
  );
};
