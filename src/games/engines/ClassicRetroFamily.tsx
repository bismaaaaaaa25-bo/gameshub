import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const TETRO_SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
];
const TETRO_COLORS = ['#38bdf8', '#fbbf24', '#a78bfa', '#fb923c', '#818cf8', '#34d399'];

const MORSE: Record<string, string> = { A: '.-', E: '.', I: '..', O: '---', S: '...', T: '-', N: '-.' };

export const ClassicRetroFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // tetris | pacman | crossword | merge_drop | exact_time | cups | morse | compass | chain_react | boggle

  const [score, setScore] = useState(0);

  // Tetris 10x16
  const [tBoard, setTBoard] = useState<number[][]>(() => Array.from({ length: 16 }, () => Array(10).fill(0)));
  const [piece, setPiece] = useState<{ shape: number[][]; color: number; x: number; y: number }>(() => ({
    shape: TETRO_SHAPES[2], color: 3, x: 3, y: 0,
  }));

  // Exact time 10.00s
  const [clockRunning, setClockRunning] = useState(false);
  const [clockStart, setClockStart] = useState(0);
  const [clockDisplay, setClockDisplay] = useState('0.00s');

  // Cup shuffle
  const [ballCup, setBallCup] = useState(1);
  const [cupsRevealed, setCupsRevealed] = useState(true);

  // Morse decoder
  const [morseChar, setMorseChar] = useState('A');

  // Compass dash
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  const [compTarget, setCompTarget] = useState(0);

  // Chain reaction 5x5
  const [crGrid, setCrGrid] = useState<{ owner: number; count: number }[][]>([]);
  const [crTurn, setCrTurn] = useState<1 | 2>(1);

  // Boggle 4x4
  const BOGGLE_LETTERS = ['S', 'T', 'A', 'R', 'P', 'L', 'E', 'N', 'C', 'O', 'D', 'I', 'G', 'M', 'H', 'E'];
  const [bogWord, setBogWord] = useState('');
  const [bogFound, setBogFound] = useState<string[]>([]);

  // Pac-Dot mini 7x7
  const [pac, setPac] = useState<[number, number]>([3, 3]);
  const [ghost, setGhost] = useState<[number, number]>([0, 0]);
  const [dots, setDots] = useState<string[]>([]);

  // Merge drop 5x5 simple falling numbers
  const [mergeCols, setMergeCols] = useState<number[][]>([[], [], [], [], []]);
  const [nextNum, setNextNum] = useState(2);

  // Mini crossword
  const CW_SOL = ['CAT', 'ARE', 'TEN'];
  const [cwVals, setCwVals] = useState(['C', '', 'T', '', 'R', '', 'T', '', '']);

  useEffect(() => {
    setScore(0);
    if (variant === 'tetris') {
      setTBoard(Array.from({ length: 16 }, () => Array(10).fill(0)));
      const idx = Math.floor(Math.random() * TETRO_SHAPES.length);
      setPiece({ shape: TETRO_SHAPES[idx], color: idx + 1, x: 3, y: 0 });
      onStatus('Arrows or buttons to move & rotate');
    } else if (variant === 'exact_time') {
      setClockRunning(false); setClockDisplay('0.00s');
      onStatus('Stop the hidden timer as close to 5.00s as possible');
    } else if (variant === 'cups') {
      const pick = Math.floor(Math.random() * 3);
      setBallCup(pick); setCupsRevealed(true);
      onStatus('Watch the emerald orb, then pick the right cup');
      const t = window.setTimeout(() => { setCupsRevealed(false); setBallCup(Math.floor(Math.random() * 3)); }, 1200);
      return () => clearTimeout(t);
    } else if (variant === 'morse') {
      const keys = Object.keys(MORSE);
      setMorseChar(keys[Math.floor(Math.random() * keys.length)]);
      onStatus('Match the Morse code sequence to its letter');
    } else if (variant === 'compass') {
      setCompTarget(Math.floor(Math.random() * 8));
      onStatus('Tap the matching compass arrow immediately');
    } else if (variant === 'chain_react') {
      setCrGrid(Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ owner: 0, count: 0 }))));
      setCrTurn(1);
      onStatus('Two players: stack cells until they explode & capture');
    } else if (variant === 'boggle') {
      setBogWord(''); setBogFound([]);
      onStatus('Tap letters to spell real 3+ letter words');
    } else if (variant === 'pacman') {
      setPac([3, 3]); setGhost([0, 0]);
      const all: string[] = [];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (!(r === 3 && c === 3)) all.push(`${r},${c}`);
      setDots(all);
      onStatus('Eat every dot while evading the red ghost');
    } else if (variant === 'merge_drop') {
      setMergeCols([[], [], [], [], []]); setNextNum(2);
      onStatus('Drop matching numbers into columns to double them');
    } else if (variant === 'crossword') {
      setCwVals(['C', '', 'T', '', 'R', '', 'T', '', '']);
      onStatus('Complete the 3×3 mini crossword: Feline / Plural be / 10');
    }
  }, [onStatus, restartSignal, variant]);

  // Tetris loop
  useEffect(() => {
    if (variant !== 'tetris') return;
    const canPlace = (b: number[][], sh: number[][], px: number, py: number) =>
      sh.every((row, ry) => row.every((cell, rx) => !cell || (py + ry >= 0 && py + ry < 16 && px + rx >= 0 && px + rx < 10 && b[py + ry][px + rx] === 0)));

    const tick = window.setInterval(() => {
      setPiece((p) => {
        if (canPlace(tBoard, p.shape, p.x, p.y + 1)) return { ...p, y: p.y + 1 };
        const next = tBoard.map((r) => [...r]);
        p.shape.forEach((row, ry) => row.forEach((cell, rx) => {
          if (cell && next[p.y + ry]?.[p.x + rx] !== undefined) next[p.y + ry][p.x + rx] = p.color;
        }));
        const kept = next.filter((r) => r.some((c) => c === 0));
        const cleared = 16 - kept.length;
        if (cleared > 0) {
          sfx.score();
          setScore((s) => { const ns = s + cleared * 100; onScore(ns); return ns; });
          while (kept.length < 16) kept.unshift(Array(10).fill(0));
        }
        setTBoard(kept);
        const ni = Math.floor(Math.random() * TETRO_SHAPES.length);
        const np = { shape: TETRO_SHAPES[ni], color: ni + 1, x: 3, y: 0 };
        if (!canPlace(kept, np.shape, np.x, np.y)) {
          sfx.lose(); onFinish({ title: 'Stack Overflow', subtitle: `Score: ${score}`, score, won: false });
        }
        return np;
      });
    }, 480);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPiece((p) => canPlace(tBoard, p.shape, p.x - 1, p.y) ? { ...p, x: p.x - 1 } : p);
      if (e.key === 'ArrowRight') setPiece((p) => canPlace(tBoard, p.shape, p.x + 1, p.y) ? { ...p, x: p.x + 1 } : p);
      if (e.key === 'ArrowDown') setPiece((p) => canPlace(tBoard, p.shape, p.x, p.y + 1) ? { ...p, y: p.y + 1 } : p);
      if (e.key === 'ArrowUp' || e.key === ' ') {
        e.preventDefault();
        setPiece((p) => {
          const rot = p.shape[0].map((_, c) => p.shape.map((r) => r[c]).reverse());
          return canPlace(tBoard, rot, p.x, p.y) ? { ...p, shape: rot } : p;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { clearInterval(tick); window.removeEventListener('keydown', onKey); };
  }, [onFinish, onScore, score, tBoard, variant]);

  // Pac-Dot ghost chase
  useEffect(() => {
    if (variant !== 'pacman') return;
    const t = window.setInterval(() => {
      setGhost(([gr, gc]) => {
        const dr = pac[0] > gr ? 1 : pac[0] < gr ? -1 : 0;
        const dc = pac[1] > gc ? 1 : pac[1] < gc ? -1 : 0;
        const nr = Math.random() < 0.5 && dr !== 0 ? gr + dr : gr;
        const nc = nr === gr ? gc + dc : gc;
        if (nr === pac[0] && nc === pac[1]) {
          sfx.lose(); onFinish({ title: 'Caught!', subtitle: `Dots eaten: ${score}`, score, won: false });
        }
        return [nr, nc];
      });
    }, 620);
    return () => clearInterval(t);
  }, [onFinish, pac, score, variant]);

  if (variant === 'tetris') {
    const view = tBoard.map((r) => [...r]);
    piece.shape.forEach((row, ry) => row.forEach((cell, rx) => {
      if (cell && view[piece.y + ry]?.[piece.x + rx] !== undefined) view[piece.y + ry][piece.x + rx] = piece.color;
    }));
    const send = (key: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-200">Score: {score}</div>
        <div className="grid grid-cols-10 gap-[2px] rounded-xl border border-white/10 bg-[#080a0f] p-2">
          {view.flat().map((c, i) => (
            <div key={i} className="h-5 w-5 rounded-[3px]" style={{ backgroundColor: c ? TETRO_COLORS[c - 1] : 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => send('ArrowLeft')} className="h-10 w-12 rounded-lg bg-white/[0.08] text-zinc-200">←</button>
          <button type="button" onClick={() => send('ArrowUp')} className="h-10 w-12 rounded-lg bg-white/[0.08] text-zinc-200">↻</button>
          <button type="button" onClick={() => send('ArrowDown')} className="h-10 w-12 rounded-lg bg-white/[0.08] text-zinc-200">↓</button>
          <button type="button" onClick={() => send('ArrowRight')} className="h-10 w-12 rounded-lg bg-white/[0.08] text-zinc-200">→</button>
        </div>
      </div>
    );
  }

  if (variant === 'exact_time') {
    const toggle = () => {
      if (!clockRunning) {
        setClockStart(performance.now());
        setClockRunning(true);
        setClockDisplay('?.??s');
        sfx.click();
      } else {
        const elapsed = (performance.now() - clockStart) / 1000;
        const diff = Math.abs(elapsed - 5.0);
        setClockRunning(false);
        setClockDisplay(`${elapsed.toFixed(2)}s`);
        const pts = Math.max(0, Math.round(100 - diff * 35));
        onScore(pts);
        sfx.win();
        onFinish({ title: `${elapsed.toFixed(2)}s`, subtitle: `Error: ${diff.toFixed(2)}s from 5.00s`, score: pts, won: diff < 0.4 });
      }
    };
    return (
      <div className="flex flex-col items-center gap-6 py-4">
        <div className="font-mono-num text-5xl font-semibold text-white">{clockDisplay}</div>
        <button type="button" onClick={toggle} className="rounded-xl bg-indigo-500 px-8 py-3.5 text-sm font-medium text-white cursor-pointer">
          {clockRunning ? 'Stop at 5.00s' : 'Start Blind Clock'}
        </button>
      </div>
    );
  }

  if (variant === 'cups') {
    const pick = (i: number) => {
      if (cupsRevealed) return;
      setCupsRevealed(true);
      if (i === ballCup) { sfx.win(); onScore(score + 1); onFinish({ title: 'Found It!', subtitle: 'Sharp tracking.', score: score + 1, won: true }); }
      else { sfx.lose(); onFinish({ title: 'Wrong Cup', subtitle: `Orb was under cup ${ballCup + 1}.`, won: false }); }
    };
    return (
      <div className="flex gap-4 py-6">
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" onClick={() => pick(i)} className={`flex h-28 w-20 flex-col items-center justify-center rounded-t-3xl rounded-b-lg border cursor-pointer transition ${cupsRevealed ? 'border-emerald-400/40 bg-white/[0.06] -translate-y-2' : 'border-white/15 bg-zinc-800 hover:-translate-y-1'}`}>
            {cupsRevealed && i === ballCup ? <span className="h-7 w-7 rounded-full bg-emerald-400" /> : <span className="text-xs text-zinc-500">{i + 1}</span>}
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'morse') {
    const keys = Object.keys(MORSE);
    const pick = (ch: string) => {
      if (ch === morseChar) { const ns = score + 1; setScore(ns); onScore(ns); sfx.score(); setMorseChar(keys[Math.floor(Math.random() * keys.length)]); }
      else sfx.error();
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-3">
        <div className="font-mono-num text-xs text-zinc-400">Score: {score}</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-8 py-4 font-mono-num text-4xl tracking-[0.2em] text-amber-300">{MORSE[morseChar]}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {keys.map((k) => <button key={k} type="button" onClick={() => pick(k)} className="h-11 w-11 rounded-lg border border-white/10 bg-white/[0.05] text-sm font-semibold text-white hover:bg-indigo-500/30 cursor-pointer">{k}</button>)}
        </div>
      </div>
    );
  }

  if (variant === 'compass') {
    const pick = (idx: number) => {
      if (idx === compTarget) { const ns = score + 1; setScore(ns); onScore(ns); sfx.score(); setCompTarget(Math.floor(Math.random() * 8)); }
      else sfx.error();
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <div className="font-mono-num text-xs text-zinc-400">Hits: {score}</div>
        <div className="font-display text-4xl font-bold text-indigo-300">{DIRS[compTarget]}</div>
        <div className="grid grid-cols-4 gap-2">
          {ARROWS.map((arr, idx) => <button key={idx} type="button" onClick={() => pick(idx)} className="h-12 w-12 rounded-lg border border-white/15 bg-white/[0.05] text-xl text-white hover:bg-indigo-500/30 cursor-pointer">{arr}</button>)}
        </div>
      </div>
    );
  }

  if (variant === 'chain_react') {
    const place = (r: number, c: number) => {
      const cell = crGrid[r][c];
      if (cell.owner !== 0 && cell.owner !== crTurn) return;
      const next = crGrid.map((row) => row.map((x) => ({ ...x })));
      const q: [number, number][] = [[r, c]];
      let guard = 0;
      while (q.length && guard++ < 40) {
        const [y, x] = q.shift()!;
        next[y][x].owner = crTurn;
        next[y][x].count++;
        if (next[y][x].count >= 3) {
          next[y][x].count = 0; next[y][x].owner = 0;
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => {
            if (next[y + dy]?.[x + dx]) q.push([y + dy, x + dx]);
          });
        }
      }
      setCrGrid(next); sfx.pop();
      setCrTurn(crTurn === 1 ? 2 : 1);
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="text-xs text-zinc-300">Player {crTurn}'s turn</div>
        <div className="grid w-full grid-cols-5 gap-1.5">
          {crGrid.map((row, r) => row.map((cell, c) => (
            <button key={`${r}-${c}`} type="button" onClick={() => place(r, c)} className={`flex aspect-square items-center justify-center rounded-lg border font-mono-num text-sm font-bold cursor-pointer ${cell.owner === 1 ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100' : cell.owner === 2 ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100' : 'border-white/10 bg-white/[0.04]'}`}>
              {cell.count > 0 ? '●'.repeat(cell.count) : ''}
            </button>
          )))}
        </div>
      </div>
    );
  }

  if (variant === 'boggle') {
    const submit = () => {
      if (bogWord.length >= 3 && !bogFound.includes(bogWord)) {
        const nf = [...bogFound, bogWord]; setBogFound(nf); onScore(nf.length); sfx.score();
      }
      setBogWord('');
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="min-h-6 font-mono-num text-lg tracking-widest text-indigo-300">{bogWord || 'TAP LETTERS'}</div>
        <div className="grid w-full grid-cols-4 gap-1.5">
          {BOGGLE_LETTERS.map((ch, i) => <button key={i} type="button" onClick={() => { setBogWord((w) => w + ch); sfx.click(); }} className="aspect-square rounded-lg border border-white/10 bg-white/[0.05] text-lg font-semibold text-white hover:bg-indigo-500/25 cursor-pointer">{ch}</button>)}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={submit} className="rounded-lg bg-indigo-500 px-5 py-2 text-xs font-medium text-white cursor-pointer">Add Word</button>
          <button type="button" onClick={() => setBogWord('')} className="rounded-lg bg-white/10 px-4 py-2 text-xs text-zinc-200 cursor-pointer">Clear</button>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] text-emerald-300">{bogFound.join(' · ')}</div>
      </div>
    );
  }

  if (variant === 'pacman') {
    const move = (dr: number, dc: number) => {
      const nr = Math.max(0, Math.min(6, pac[0] + dr));
      const nc = Math.max(0, Math.min(6, pac[1] + dc));
      setPac([nr, nc]); sfx.move();
      const key = `${nr},${nc}`;
      if (dots.includes(key)) {
        const nd = dots.filter((d) => d !== key);
        setDots(nd); const ns = score + 10; setScore(ns); onScore(ns);
        if (nd.length === 0) { sfx.win(); onFinish({ title: 'Maze Cleared', subtitle: `Score: ${ns}`, score: ns, won: true }); }
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-300">Score: {score} · Dots left: {dots.length}</div>
        <div className="grid w-full grid-cols-7 gap-1 rounded-xl border border-white/10 bg-[#080b12] p-2">
          {Array.from({ length: 49 }).map((_, i) => {
            const r = Math.floor(i / 7), c = i % 7;
            const isPac = pac[0] === r && pac[1] === c;
            const isGhost = ghost[0] === r && ghost[1] === c;
            const hasDot = dots.includes(`${r},${c}`);
            return (
              <div key={i} className="flex aspect-square items-center justify-center rounded bg-white/[0.03]">
                {isPac ? <span className="h-5 w-5 rounded-full bg-amber-400" /> : isGhost ? <span className="h-5 w-5 rounded-t-full bg-rose-500" /> : hasDot ? <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" /> : null}
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div /><button type="button" onClick={() => move(-1, 0)} className="h-9 w-11 rounded bg-white/10">↑</button><div />
          <button type="button" onClick={() => move(0, -1)} className="h-9 w-11 rounded bg-white/10">←</button>
          <button type="button" onClick={() => move(1, 0)} className="h-9 w-11 rounded bg-white/10">↓</button>
          <button type="button" onClick={() => move(0, 1)} className="h-9 w-11 rounded bg-white/10">→</button>
        </div>
      </div>
    );
  }

  if (variant === 'merge_drop') {
    const drop = (col: number) => {
      const next = mergeCols.map((c) => [...c]);
      const c = next[col];
      if (c.length && c[c.length - 1] === nextNum) {
        c[c.length - 1] *= 2;
        const ns = score + c[c.length - 1]; setScore(ns); onScore(ns); sfx.score();
      } else {
        if (c.length >= 5) { sfx.lose(); onFinish({ title: 'Column Full', subtitle: `Score: ${score}`, score, won: false }); return; }
        c.push(nextNum); sfx.pop();
      }
      setMergeCols(next);
      setNextNum([2, 4, 8][Math.floor(Math.random() * 3)]);
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-300">Score: {score} · Next: <strong className="text-indigo-300">{nextNum}</strong></div>
        <div className="grid w-full grid-cols-5 gap-1.5">
          {mergeCols.map((col, ci) => (
            <button key={ci} type="button" onClick={() => drop(ci)} className="flex h-44 flex-col-reverse gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 hover:border-indigo-400/50 cursor-pointer">
              {col.map((val, vi) => (
                <div key={vi} className="flex h-7 w-full items-center justify-center rounded bg-indigo-500/75 font-mono-num text-xs font-semibold text-white">{val}</div>
              ))}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Mini crossword 3x3
  const updateCw = (i: number, ch: string) => {
    const next = [...cwVals]; next[i] = ch.toUpperCase().slice(0, 1); setCwVals(next);
    const r0 = next.slice(0, 3).join(''), r1 = next.slice(3, 6).join(''), r2 = next.slice(6, 9).join('');
    if (r0 === CW_SOL[0] && r1 === CW_SOL[1] && r2 === CW_SOL[2]) {
      sfx.win(); onFinish({ title: 'Crossword Solved', subtitle: 'CAT · ARE · TEN', won: true });
    }
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs text-zinc-400">1. Feline · 2. Plural "be" · 3. Decimal base</div>
      <div className="grid grid-cols-3 gap-1.5">
        {cwVals.map((val, i) => (
          <input key={i} value={val} onChange={(e) => updateCw(i, e.target.value)} maxLength={1} className="h-14 w-14 rounded-lg border border-white/15 bg-white/[0.06] text-center font-mono-num text-2xl font-bold uppercase text-white outline-none focus:border-indigo-400" />
        ))}
      </div>
    </div>
  );
};
