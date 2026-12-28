import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const MM_COLORS = ['#f43f5e', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa'];

export const LogicBrainFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // hanoi | mastermind | battleship | flow | maze_escape | sokoban | queens | magic_sq | pattern_copy | knight

  // Hanoi
  const [pegs, setPegs] = useState<number[][]>([[4, 3, 2, 1], [], []]);
  const [fromPeg, setFromPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);

  // Mastermind
  const [secret, setSecret] = useState<number[]>([]);
  const [mmRows, setMmRows] = useState<{ guess: number[]; exact: number; close: number }[]>([]);
  const [mmCur, setMmCur] = useState<number[]>([0, 1, 2, 3]);

  // Battleship (5x5 grid with 4 hidden ship tiles)
  const [ships, setShips] = useState<number[]>([]);
  const [hits, setHits] = useState<number[]>([]);
  const [misses, setMisses] = useState<number[]>([]);

  // Flow link (5x5, pair 1 and 2)
  const [flowGrid, setFlowGrid] = useState<number[][]>([]);
  const [flowColor, setFlowColor] = useState<number>(1);

  // Maze Escape (7x7)
  const MAZE = [
    [0, 0, 1, 0, 0, 0, 0],
    [1, 0, 1, 0, 1, 1, 0],
    [0, 0, 0, 0, 1, 0, 0],
    [0, 1, 1, 0, 0, 0, 1],
    [0, 0, 1, 1, 1, 0, 0],
    [1, 0, 0, 0, 1, 1, 0],
    [0, 0, 1, 0, 0, 0, 0],
  ];
  const [pos, setPos] = useState<[number, number]>([0, 0]);

  // Sokoban (5x5)
  const [sokoPlayer, setSokoPlayer] = useState<[number, number]>([2, 1]);
  const [sokoBox, setSokoBox] = useState<[number, number]>([2, 2]);
  const SOKO_GOAL: [number, number] = [2, 4];

  // N-Queens 4x4
  const [queens, setQueens] = useState<number[]>([]);

  // Magic square 3x3 (sum = 15)
  const [magic, setMagic] = useState<number[]>([8, 1, 0, 3, 5, 7, 4, 9, 0]);

  // Pattern copy 4x4
  const [targetPat, setTargetPat] = useState<boolean[]>([]);
  const [userPat, setUserPat] = useState<boolean[]>([]);

  // Knight tour 5x5
  const [knightPos, setKnightPos] = useState<[number, number]>([0, 0]);
  const [visited, setVisited] = useState<string[]>(['0,0']);

  useEffect(() => {
    setMoves(0);
    setFromPeg(null);
    if (variant === 'hanoi') {
      setPegs([[4, 3, 2, 1], [], []]);
      onStatus('Move all 4 disks to the rightmost peg');
    } else if (variant === 'mastermind') {
      setSecret(Array.from({ length: 4 }, () => Math.floor(Math.random() * 5)));
      setMmRows([]);
      setMmCur([0, 1, 2, 3]);
      onStatus('Crack the 4-color code in 8 tries');
    } else if (variant === 'battleship') {
      const cells = Array.from({ length: 25 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, 5);
      setShips(cells); setHits([]); setMisses([]);
      onStatus('Find all 5 hidden naval targets');
    } else if (variant === 'flow') {
      const g = Array.from({ length: 5 }, () => Array(5).fill(0));
      g[0][0] = 1; g[4][1] = 1;
      g[0][4] = 2; g[3][4] = 2;
      setFlowGrid(g); setFlowColor(1);
      onStatus('Fill both color routes seamlessly across the grid');
    } else if (variant === 'maze_escape') {
      setPos([0, 0]);
      onStatus('Navigate from top-left to bottom-right emerald exit');
    } else if (variant === 'sokoban') {
      setSokoPlayer([2, 1]); setSokoBox([2, 2]);
      onStatus('Push the amber crate onto the emerald target');
    } else if (variant === 'queens') {
      setQueens([]);
      onStatus('Place 4 non-attacking queens on the 4×4 board');
    } else if (variant === 'magic_sq') {
      setMagic([8, 1, 0, 3, 5, 7, 4, 9, 0]);
      onStatus('Tap blank cells until every row & col equals 15');
    } else if (variant === 'pattern_copy') {
      const p = Array.from({ length: 16 }, () => Math.random() < 0.45);
      setTargetPat(p); setUserPat(Array(16).fill(false));
      onStatus('Mirror the blueprint pattern cleanly');
    } else if (variant === 'knight') {
      setKnightPos([0, 0]); setVisited(['0,0']);
      onStatus('Jump in L-shapes to visit as many tiles as possible');
    }
  }, [onStatus, restartSignal, variant]);

  useEffect(() => {
    if (variant !== 'maze_escape' && variant !== 'sokoban') return;
    const onKey = (e: KeyboardEvent) => {
      const dirs: Record<string, [number, number]> = {
        ArrowUp: [-1, 0], w: [-1, 0],
        ArrowDown: [1, 0], s: [1, 0],
        ArrowLeft: [0, -1], a: [0, -1],
        ArrowRight: [0, 1], d: [0, 1],
      };
      const d = dirs[e.key] || dirs[e.key.toLowerCase()];
      if (!d) return;
      e.preventDefault();
      if (variant === 'maze_escape') {
        const nr = pos[0] + d[0], nc = pos[1] + d[1];
        if (nr < 0 || nr >= 7 || nc < 0 || nc >= 7 || MAZE[nr][nc] === 1) return;
        setPos([nr, nc]); setMoves((m) => m + 1); sfx.move();
        if (nr === 6 && nc === 6) {
          sfx.win(); onScore(moves + 1);
          onFinish({ title: 'Maze Escaped', subtitle: `Reached exit in ${moves + 1} steps.`, score: moves + 1, scoreLabel: `${moves + 1} moves`, won: true });
        }
      } else {
        const nr = sokoPlayer[0] + d[0], nc = sokoPlayer[1] + d[1];
        if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5) return;
        if (nr === sokoBox[0] && nc === sokoBox[1]) {
          const br = nr + d[0], bc = nc + d[1];
          if (br < 0 || br >= 5 || bc < 0 || bc >= 5) return;
          setSokoBox([br, bc]); setSokoPlayer([nr, nc]); sfx.pop();
          if (br === SOKO_GOAL[0] && bc === SOKO_GOAL[1]) {
            sfx.win(); onFinish({ title: 'Crate Docked', subtitle: 'Delivered cleanly!', won: true });
          }
        } else {
          setSokoPlayer([nr, nc]); sfx.move();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (variant === 'hanoi') {
    const tapPeg = (idx: number) => {
      if (fromPeg === null) {
        if (!pegs[idx].length) return;
        setFromPeg(idx); sfx.click(); return;
      }
      if (fromPeg === idx) { setFromPeg(null); return; }
      const src = pegs[fromPeg], dst = pegs[idx];
      const disk = src[src.length - 1];
      if (!dst.length || disk < dst[dst.length - 1]) {
        const next = pegs.map((p) => [...p]);
        next[idx].push(next[fromPeg].pop()!);
        setPegs(next); setMoves((m) => m + 1); sfx.pop();
        if (next[2].length === 4) {
          sfx.win(); onScore(moves + 1);
          onFinish({ title: 'Tower Complete', subtitle: `Optimal is 15. You used ${moves + 1}.`, score: moves + 1, scoreLabel: `${moves + 1} moves`, won: true });
        }
      } else sfx.error();
      setFromPeg(null);
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-4">
        <div className="font-mono-num text-xs text-zinc-300">Moves: {moves} (optimal 15)</div>
        <div className="grid w-full grid-cols-3 gap-3">
          {pegs.map((peg, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => tapPeg(idx)}
              className={`flex h-44 flex-col-reverse items-center justify-start gap-1.5 rounded-xl border p-3 transition cursor-pointer ${
                fromPeg === idx ? 'border-indigo-400 bg-indigo-500/15' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
              }`}
            >
              {peg.map((d) => (
                <div
                  key={d}
                  className="h-6 rounded-md bg-indigo-400"
                  style={{ width: `${d * 22 + 12}%`, opacity: 0.45 + d * 0.14 }}
                />
              ))}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'mastermind') {
    const check = () => {
      let exact = 0;
      const sc = [...secret], gc = [...mmCur];
      for (let i = 0; i < 4; i++) {
        if (gc[i] === sc[i]) { exact++; sc[i] = -1; gc[i] = -2; }
      }
      let close = 0;
      for (let i = 0; i < 4; i++) {
        if (gc[i] >= 0) {
          const j = sc.indexOf(gc[i]);
          if (j >= 0) { close++; sc[j] = -1; }
        }
      }
      const next = [...mmRows, { guess: [...mmCur], exact, close }];
      setMmRows(next);
      if (exact === 4) { sfx.win(); onScore(9 - next.length); onFinish({ title: 'Code Broken', subtitle: `Cracked in ${next.length}/8 turns.`, score: 9 - next.length, won: true }); }
      else if (next.length >= 8) { sfx.lose(); onFinish({ title: 'Code Locked', subtitle: 'All 8 attempts exhausted.', won: false }); }
      else sfx.flip();
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="flex w-full flex-col gap-1.5 max-h-48 overflow-y-auto scrollbar-thin">
          {mmRows.map((row, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-1.5">
              <div className="flex gap-1.5">
                {row.guess.map((c, j) => <span key={j} className="h-5 w-5 rounded-full" style={{ backgroundColor: MM_COLORS[c] }} />)}
              </div>
              <span className="font-mono-num text-[11px] text-zinc-300">{row.exact}● {row.close}○</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          {mmCur.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { const n = [...mmCur]; n[i] = (n[i] + 1) % 5; setMmCur(n); sfx.click(); }}
              className="h-10 w-10 rounded-full border-2 border-white/25 cursor-pointer"
              style={{ backgroundColor: MM_COLORS[c] }}
            />
          ))}
        </div>
        <button type="button" onClick={check} className="rounded-lg bg-indigo-500 px-6 py-2 text-xs font-medium text-white cursor-pointer">Submit Code</button>
      </div>
    );
  }

  if (variant === 'battleship') {
    const fire = (idx: number) => {
      if (hits.includes(idx) || misses.includes(idx)) return;
      if (ships.includes(idx)) {
        const nh = [...hits, idx]; setHits(nh); sfx.score();
        if (nh.length === ships.length) { sfx.win(); onFinish({ title: 'Fleet Sunk', subtitle: `Cleared in ${nh.length + misses.length} salvos.`, score: Math.max(1, 26 - (nh.length + misses.length)), won: true }); }
      } else { setMisses([...misses, idx]); sfx.error(); }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-300">Targets hit: {hits.length} / 5</div>
        <div className="grid w-full grid-cols-5 gap-1.5">
          {Array.from({ length: 25 }).map((_, i) => {
            const isHit = hits.includes(i), isMiss = misses.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => fire(i)}
                className={`aspect-square rounded-lg border font-mono-num text-sm cursor-pointer ${
                  isHit ? 'border-rose-400 bg-rose-500/35 text-rose-100' : isMiss ? 'border-white/5 bg-white/[0.02] text-zinc-600' : 'border-white/10 bg-white/[0.05] hover:bg-indigo-500/20'
                }`}
              >
                {isHit ? '×' : isMiss ? '·' : ''}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'flow') {
    const tap = (r: number, c: number) => {
      const next = flowGrid.map((row) => [...row]);
      next[r][c] = next[r][c] === flowColor ? 0 : flowColor;
      setFlowGrid(next); sfx.click();
      if (next.flat().filter((v) => v > 0).length >= 16) { sfx.win(); onFinish({ title: 'Routes Linked', subtitle: 'Grid energized.', won: true }); }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => setFlowColor(1)} className={`rounded-lg px-4 py-1.5 text-xs ${flowColor === 1 ? 'bg-indigo-500 text-white' : 'bg-white/[0.06] text-zinc-300'}`}>Blue Line</button>
          <button type="button" onClick={() => setFlowColor(2)} className={`rounded-lg px-4 py-1.5 text-xs ${flowColor === 2 ? 'bg-emerald-500 text-zinc-950' : 'bg-white/[0.06] text-zinc-300'}`}>Green Line</button>
        </div>
        <div className="grid w-full grid-cols-5 gap-1.5">
          {flowGrid.map((row, r) => row.map((v, c) => (
            <button key={`${r}-${c}`} type="button" onClick={() => tap(r, c)} className={`aspect-square rounded-lg border border-white/10 cursor-pointer ${v === 1 ? 'bg-indigo-500' : v === 2 ? 'bg-emerald-500' : 'bg-white/[0.04]'}`} />
          )))}
        </div>
      </div>
    );
  }

  if (variant === 'maze_escape' || variant === 'sokoban') {
    const n = variant === 'maze_escape' ? 7 : 5;
    const nudge = (dr: number, dc: number) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: dr === -1 ? 'ArrowUp' : dr === 1 ? 'ArrowDown' : dc === -1 ? 'ArrowLeft' : 'ArrowRight' }));
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="grid w-full gap-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {Array.from({ length: n * n }).map((_, idx) => {
            const r = Math.floor(idx / n), c = idx % n;
            const isWall = variant === 'maze_escape' && MAZE[r][c] === 1;
            const isPlayer = variant === 'maze_escape' ? pos[0] === r && pos[1] === c : sokoPlayer[0] === r && sokoPlayer[1] === c;
            const isGoal = variant === 'maze_escape' ? r === 6 && c === 6 : r === SOKO_GOAL[0] && c === SOKO_GOAL[1];
            const isBox = variant === 'sokoban' && sokoBox[0] === r && sokoBox[1] === c;
            return (
              <div key={idx} className={`flex aspect-square items-center justify-center rounded-md border ${
                isWall ? 'bg-zinc-700 border-zinc-600' : isPlayer ? 'bg-indigo-500 border-indigo-300' : isBox ? 'bg-amber-400 border-amber-200' : isGoal ? 'bg-emerald-500/35 border-emerald-400' : 'bg-white/[0.04] border-white/[0.06]'
              }`} />
            );
          })}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button type="button" onClick={() => nudge(-1, 0)} className="h-10 w-12 rounded-lg bg-white/[0.07] text-zinc-200">↑</button>
          <div />
          <button type="button" onClick={() => nudge(0, -1)} className="h-10 w-12 rounded-lg bg-white/[0.07] text-zinc-200">←</button>
          <button type="button" onClick={() => nudge(1, 0)} className="h-10 w-12 rounded-lg bg-white/[0.07] text-zinc-200">↓</button>
          <button type="button" onClick={() => nudge(0, 1)} className="h-10 w-12 rounded-lg bg-white/[0.07] text-zinc-200">→</button>
        </div>
      </div>
    );
  }

  if (variant === 'queens') {
    const toggle = (idx: number) => {
      const next = queens.includes(idx) ? queens.filter((q) => q !== idx) : queens.length < 4 ? [...queens, idx] : queens;
      setQueens(next); sfx.click();
      if (next.length === 4) {
        let valid = true;
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            const r1 = Math.floor(next[i] / 4), c1 = next[i] % 4;
            const r2 = Math.floor(next[j] / 4), c2 = next[j] % 4;
            if (r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2)) valid = false;
          }
        }
        if (valid) { sfx.win(); onFinish({ title: '4-Queens Solved', subtitle: 'Zero attacking lines!', won: true }); }
      }
    };
    return (
      <div className="grid w-full max-w-xs grid-cols-4 overflow-hidden rounded-xl border border-white/15">
        {Array.from({ length: 16 }).map((_, i) => (
          <button key={i} type="button" onClick={() => toggle(i)} className={`flex aspect-square items-center justify-center text-2xl cursor-pointer ${((Math.floor(i / 4) + (i % 4)) % 2 === 0) ? 'bg-zinc-800/80' : 'bg-zinc-900/50'} text-amber-300`}>
            {queens.includes(i) ? '♛' : ''}
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'magic_sq') {
    const cycle = (idx: number) => {
      if (idx !== 2 && idx !== 8) return;
      const n = [...magic];
      n[idx] = n[idx] === 6 ? 2 : 6;
      setMagic(n); sfx.click();
      if (n[2] === 6 && n[8] === 2) { sfx.win(); onFinish({ title: 'Magic 15 Achieved', subtitle: 'All rows, columns, and diagonals sum to 15.', won: true }); }
    };
    return (
      <div className="grid w-full max-w-[240px] grid-cols-3 gap-2">
        {magic.map((v, i) => (
          <button key={i} type="button" onClick={() => cycle(i)} className={`flex aspect-square items-center justify-center rounded-xl border font-mono-num text-xl font-semibold ${i === 2 || i === 8 ? 'border-indigo-400 bg-indigo-500/20 text-white cursor-pointer' : 'border-white/10 bg-white/[0.04] text-zinc-300'}`}>
            {v || '?'}
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'pattern_copy') {
    const toggle = (i: number) => {
      const next = [...userPat]; next[i] = !next[i]; setUserPat(next); sfx.click();
      if (JSON.stringify(next) === JSON.stringify(targetPat)) { sfx.win(); onFinish({ title: 'Exact Mirror', subtitle: 'Blueprint matched.', won: true }); }
    };
    return (
      <div className="flex items-center gap-6">
        <div className="grid w-32 grid-cols-4 gap-1">
          {targetPat.map((on, i) => <div key={i} className={`aspect-square rounded ${on ? 'bg-emerald-400' : 'bg-white/[0.05]'}`} />)}
        </div>
        <div className="grid w-36 grid-cols-4 gap-1.5">
          {userPat.map((on, i) => <button key={i} type="button" onClick={() => toggle(i)} className={`aspect-square rounded cursor-pointer ${on ? 'bg-indigo-400' : 'bg-white/[0.08]'}`} />)}
        </div>
      </div>
    );
  }

  // Knight Tour 5x5
  const jump = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (visited.includes(key)) return;
    const dr = Math.abs(r - knightPos[0]), dc = Math.abs(c - knightPos[1]);
    if (!((dr === 2 && dc === 1) || (dr === 1 && dc === 2))) return;
    const nv = [...visited, key];
    setKnightPos([r, c]); setVisited(nv); onScore(nv.length); sfx.pop();
    if (nv.length === 25) { sfx.win(); onFinish({ title: 'Full Tour!', subtitle: 'Visited all 25 squares!', score: 25, won: true }); }
  };
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3">
      <div className="font-mono-num text-xs text-zinc-300">Squares visited: {visited.length} / 25</div>
      <div className="grid w-full grid-cols-5 overflow-hidden rounded-xl border border-white/15">
        {Array.from({ length: 25 }).map((_, i) => {
          const r = Math.floor(i / 5), c = i % 5;
          const isCur = knightPos[0] === r && knightPos[1] === c;
          const isVis = visited.includes(`${r},${c}`);
          const dr = Math.abs(r - knightPos[0]), dc = Math.abs(c - knightPos[1]);
          const valid = !isVis && ((dr === 2 && dc === 1) || (dr === 1 && dc === 2));
          return (
            <button key={i} type="button" onClick={() => jump(r, c)} className={`flex aspect-square items-center justify-center text-lg cursor-pointer ${isCur ? 'bg-indigo-500 text-white' : isVis ? 'bg-emerald-500/25 text-emerald-200' : valid ? 'bg-white/[0.12] hover:bg-indigo-400/40' : 'bg-white/[0.03]'}`}>
              {isCur ? '♞' : isVis ? visited.indexOf(`${r},${c}`) + 1 : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
};
