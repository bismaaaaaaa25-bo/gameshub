import React, { useCallback, useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const TILE_COLORS: Record<number, string> = {
  0: 'bg-white/[0.04] text-transparent',
  2: 'bg-zinc-800 text-zinc-100',
  4: 'bg-zinc-700 text-zinc-100',
  8: 'bg-indigo-500/70 text-white',
  16: 'bg-indigo-500 text-white',
  32: 'bg-violet-500/85 text-white',
  64: 'bg-purple-500 text-white',
  128: 'bg-amber-500/85 text-zinc-950',
  256: 'bg-amber-400 text-zinc-950',
  512: 'bg-emerald-500/85 text-zinc-950',
  1024: 'bg-emerald-400 text-zinc-950',
  2048: 'bg-white text-zinc-950',
};

function spawn2048(board: number[][]): number[][] {
  const empty: [number, number][] = [];
  board.forEach((r, y) => r.forEach((v, x) => { if (v === 0) empty.push([y, x]); }));
  if (!empty.length) return board;
  const [y, x] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((r) => [...r]);
  next[y][x] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

const NONO_PUZZLE = [
  [0, 1, 1, 1, 0],
  [1, 0, 1, 0, 1],
  [1, 1, 1, 1, 1],
  [0, 1, 0, 1, 0],
  [0, 1, 1, 1, 0],
];

function getClues(line: number[]): string {
  const runs: number[] = [];
  let c = 0;
  for (const v of line) {
    if (v === 1) c++;
    else if (c > 0) { runs.push(c); c = 0; }
  }
  if (c > 0) runs.push(c);
  return runs.length ? runs.join(' ') : '0';
}

export const GridPuzzleFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // 2048_4 | 2048_5 | 2048_3 | lights_4 | lights_5 | slide_3 | slide_4 | mines_8 | mines_10 | flood | nonogram | pipes

  const is2048 = variant.startsWith('2048_');
  const isLights = variant.startsWith('lights_');
  const isSlide = variant.startsWith('slide_');
  const isMines = variant.startsWith('mines_');

  const n2048 = variant === '2048_5' ? 5 : variant === '2048_3' ? 3 : 4;
  const nLights = variant === 'lights_5' ? 5 : 4;
  const nSlide = variant === 'slide_4' ? 4 : 3;
  const nMines = variant === 'mines_10' ? 10 : 8;
  const mineCount = variant === 'mines_10' ? 16 : 9;

  // 2048 state
  const [board2048, setBoard2048] = useState<number[][]>([]);
  const [score, setScore] = useState(0);

  // Lights state
  const [lights, setLights] = useState<boolean[][]>([]);
  const [moves, setMoves] = useState(0);

  // Slide state
  const [tiles, setTiles] = useState<number[]>([]);

  // Mines state
  const [mines, setMines] = useState<boolean[][]>([]);
  const [revealed, setRevealed] = useState<boolean[][]>([]);
  const [flagged, setFlagged] = useState<boolean[][]>([]);

  // Flood fill state
  const FLOOD_COLORS = ['#818cf8', '#34d399', '#fbbf24', '#fb7185', '#38bdf8'];
  const [floodGrid, setFloodGrid] = useState<number[][]>([]);
  const [floodLeft, setFloodLeft] = useState(20);

  // Nonogram state
  const [nono, setNono] = useState<number[][]>([]);

  // Pipes rotation state (all must be 0 mod 2 for horizontal/vertical alignment)
  const [pipes, setPipes] = useState<number[][]>([]);

  useEffect(() => {
    setMoves(0);
    setScore(0);

    if (is2048) {
      let b = Array.from({ length: n2048 }, () => Array(n2048).fill(0));
      b = spawn2048(spawn2048(b));
      setBoard2048(b);
      onStatus('Arrow keys or WASD to merge tiles');
    } else if (isLights) {
      let g = Array.from({ length: nLights }, () => Array(nLights).fill(false));
      const toggles = nLights * 2 + 2;
      for (let t = 0; t < toggles; t++) {
        const y = Math.floor(Math.random() * nLights);
        const x = Math.floor(Math.random() * nLights);
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => {
          if (y + dy >= 0 && y + dy < nLights && x + dx >= 0 && x + dx < nLights) {
            g[y + dy][x + dx] = !g[y + dy][x + dx];
          }
        });
      }
      setLights(g);
      onStatus('Turn off every lit tile');
    } else if (isSlide) {
      const size = nSlide * nSlide;
      const arr = Array.from({ length: size }, (_, i) => (i + 1) % size);
      // Legal random shuffle from solved state so always solvable
      let empty = size - 1;
      for (let i = 0; i < size * 18; i++) {
        const ey = Math.floor(empty / nSlide);
        const ex = empty % nSlide;
        const adj: number[] = [];
        if (ey > 0) adj.push((ey - 1) * nSlide + ex);
        if (ey < nSlide - 1) adj.push((ey + 1) * nSlide + ex);
        if (ex > 0) adj.push(ey * nSlide + ex - 1);
        if (ex < nSlide - 1) adj.push(ey * nSlide + ex + 1);
        const pick = adj[Math.floor(Math.random() * adj.length)];
        [arr[empty], arr[pick]] = [arr[pick], arr[empty]];
        empty = pick;
      }
      setTiles(arr);
      onStatus('Arrange tiles in ascending order');
    } else if (isMines) {
      const m = Array.from({ length: nMines }, () => Array(nMines).fill(false));
      let placed = 0;
      while (placed < mineCount) {
        const y = Math.floor(Math.random() * nMines);
        const x = Math.floor(Math.random() * nMines);
        if (!m[y][x]) { m[y][x] = true; placed++; }
      }
      setMines(m);
      setRevealed(Array.from({ length: nMines }, () => Array(nMines).fill(false)));
      setFlagged(Array.from({ length: nMines }, () => Array(nMines).fill(false)));
      onStatus('Click to reveal · Right-click to flag');
    } else if (variant === 'flood') {
      const g = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => Math.floor(Math.random() * FLOOD_COLORS.length))
      );
      setFloodGrid(g);
      setFloodLeft(20);
      onStatus('Unify the board in one color');
    } else if (variant === 'nonogram') {
      setNono(Array.from({ length: 5 }, () => Array(5).fill(0)));
      onStatus('Match the row & column clues');
    } else if (variant === 'pipes') {
      setPipes(
        Array.from({ length: 4 }, () =>
          Array.from({ length: 4 }, () => Math.floor(Math.random() * 4))
        )
      );
      onStatus('Rotate every conduit horizontal to align power');
    }
  }, [FLOOD_COLORS.length, is2048, isLights, isMines, isSlide, mineCount, n2048, nLights, nMines, nSlide, onStatus, restartSignal, variant]);

  // 2048 movement
  const move2048 = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (!is2048 || !board2048.length) return;
      let gained = 0;
      const next = board2048.map((r) => [...r]);

      const slide = (line: number[]) => {
        const vals = line.filter(Boolean);
        const out: number[] = [];
        for (let i = 0; i < vals.length; i++) {
          if (vals[i] === vals[i + 1]) {
            const merged = vals[i] * 2;
            out.push(merged);
            gained += merged;
            i++;
          } else out.push(vals[i]);
        }
        while (out.length < n2048) out.push(0);
        return out;
      };

      for (let i = 0; i < n2048; i++) {
        const coords: [number, number][] = [];
        for (let s = 0; s < n2048; s++) {
          if (dir === 'left') coords.push([i, s]);
          if (dir === 'right') coords.push([i, n2048 - 1 - s]);
          if (dir === 'up') coords.push([s, i]);
          if (dir === 'down') coords.push([n2048 - 1 - s, i]);
        }
        const updated = slide(coords.map(([y, x]) => next[y][x]));
        coords.forEach(([y, x], idx) => { next[y][x] = updated[idx]; });
      }

      if (JSON.stringify(next) === JSON.stringify(board2048)) return;
      const spawned = spawn2048(next);
      setBoard2048(spawned);
      const ns = score + gained;
      setScore(ns);
      onScore(ns);
      sfx.move();

      const hasMove = spawned.some((r, y) =>
        r.some((v, x) => v === 0 || (x < n2048 - 1 && v === r[x + 1]) || (y < n2048 - 1 && v === spawned[y + 1][x]))
      );
      if (spawned.some((r) => r.includes(2048))) {
        sfx.win();
        onFinish({ title: 'Reached 2048', subtitle: `Score: ${ns}`, score: ns, won: true });
      } else if (!hasMove) {
        sfx.lose();
        onFinish({ title: 'No Moves Left', subtitle: `Final score: ${ns}`, score: ns, won: false });
      }
    },
    [board2048, is2048, n2048, onFinish, onScore, score]
  );

  useEffect(() => {
    if (!is2048) return;
    const onKey = (e: KeyboardEvent) => {
      const m: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left', a: 'left',
        ArrowRight: 'right', d: 'right',
        ArrowUp: 'up', w: 'up',
        ArrowDown: 'down', s: 'down',
      };
      const dir = m[e.key] || m[e.key.toLowerCase()];
      if (dir) { e.preventDefault(); move2048(dir); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [is2048, move2048]);

  if (is2048) {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Score: {score}</div>
        <div
          className="grid w-full gap-2 rounded-xl border border-white/10 bg-[#101218] p-2.5"
          style={{ gridTemplateColumns: `repeat(${n2048}, minmax(0, 1fr))` }}
        >
          {board2048.flat().map((val, i) => (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-lg font-mono-num text-lg font-semibold transition-all duration-100 ${
                TILE_COLORS[val] || 'bg-indigo-300 text-zinc-950'
              }`}
            >
              {val || ''}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button type="button" onClick={() => move2048('up')} className="h-10 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 cursor-pointer">↑</button>
          <div />
          <button type="button" onClick={() => move2048('left')} className="h-10 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 cursor-pointer">←</button>
          <button type="button" onClick={() => move2048('down')} className="h-10 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 cursor-pointer">↓</button>
          <button type="button" onClick={() => move2048('right')} className="h-10 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 cursor-pointer">→</button>
        </div>
      </div>
    );
  }

  if (isLights) {
    const toggle = (y: number, x: number) => {
      const next = lights.map((r) => [...r]);
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => {
        if (y + dy >= 0 && y + dy < nLights && x + dx >= 0 && x + dx < nLights) {
          next[y + dy][x + dx] = !next[y + dy][x + dx];
        }
      });
      setLights(next);
      const nm = moves + 1;
      setMoves(nm);
      sfx.flip();
      if (next.every((r) => r.every((c) => !c))) {
        onScore(nm);
        sfx.win();
        onFinish({ title: 'All Lights Out', subtitle: `Solved in ${nm} moves.`, score: nm, scoreLabel: `${nm} moves`, won: true });
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Moves: {moves}</div>
        <div
          className="grid w-full gap-2 rounded-xl border border-white/10 bg-[#0d0f15] p-3"
          style={{ gridTemplateColumns: `repeat(${nLights}, minmax(0, 1fr))` }}
        >
          {lights.map((row, y) =>
            row.map((on, x) => (
              <button
                key={`${y}-${x}`}
                type="button"
                onClick={() => toggle(y, x)}
                className={`aspect-square rounded-lg border transition-all duration-150 cursor-pointer ${
                  on
                    ? 'border-amber-300/60 bg-amber-400/85 shadow-md shadow-amber-400/20'
                    : 'border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08]'
                }`}
                aria-label={`Light ${y + 1},${x + 1}`}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  if (isSlide) {
    const tapTile = (idx: number) => {
      const empty = tiles.indexOf(0);
      const y1 = Math.floor(idx / nSlide), x1 = idx % nSlide;
      const y2 = Math.floor(empty / nSlide), x2 = empty % nSlide;
      if (Math.abs(y1 - y2) + Math.abs(x1 - x2) !== 1) return;
      const next = [...tiles];
      [next[idx], next[empty]] = [next[empty], next[idx]];
      setTiles(next);
      const nm = moves + 1;
      setMoves(nm);
      sfx.move();
      const solved = next.every((v, i) => v === (i + 1) % (nSlide * nSlide));
      if (solved) {
        onScore(nm);
        sfx.win();
        onFinish({ title: 'Solved', subtitle: `Completed in ${nm} moves.`, score: nm, scoreLabel: `${nm} moves`, won: true });
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Moves: {moves}</div>
        <div
          className="grid w-full gap-2 rounded-xl border border-white/10 bg-[#0d0f15] p-2.5"
          style={{ gridTemplateColumns: `repeat(${nSlide}, minmax(0, 1fr))` }}
        >
          {tiles.map((v, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => tapTile(idx)}
              className={`aspect-square rounded-lg font-mono-num text-lg font-semibold transition-all duration-150 cursor-pointer ${
                v === 0
                  ? 'bg-transparent cursor-default'
                  : 'border border-white/10 bg-zinc-800 text-zinc-100 hover:border-indigo-400/50 hover:bg-zinc-700'
              }`}
            >
              {v || ''}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (isMines) {
    const countAdj = (y: number, x: number) => {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (mines[y + dy]?.[x + dx]) c++;
        }
      }
      return c;
    };

    const reveal = (sy: number, sx: number) => {
      if (!mines.length || revealed[sy]?.[sx] || flagged[sy]?.[sx]) return;
      if (mines[sy][sx]) {
        sfx.lose();
        setRevealed(mines.map((r) => r.map(() => true)));
        onFinish({ title: 'Mine Triggered', subtitle: 'Watch the adjacent numbers.', won: false });
        return;
      }
      const next = revealed.map((r) => [...r]);
      const stack: [number, number][] = [[sy, sx]];
      while (stack.length) {
        const [y, x] = stack.pop()!;
        if (y < 0 || y >= nMines || x < 0 || x >= nMines || next[y][x]) continue;
        next[y][x] = true;
        if (countAdj(y, x) === 0) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) stack.push([y + dy, x + dx]);
          }
        }
      }
      setRevealed(next);
      sfx.pop();
      const safeLeft = next.flat().filter((v, i) => !v && !mines.flat()[i]).length;
      if (safeLeft === 0) {
        sfx.win();
        onFinish({ title: 'Field Cleared', subtitle: 'All safe cells uncovered.', won: true });
      }
    };

    const toggleFlag = (e: React.MouseEvent, y: number, x: number) => {
      e.preventDefault();
      if (revealed[y]?.[x]) return;
      const next = flagged.map((r) => [...r]);
      next[y][x] = !next[y][x];
      setFlagged(next);
      sfx.click();
    };

    const flagsUsed = flagged.flat().filter(Boolean).length;
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-300">
          Mines: {mineCount} · Flagged: {flagsUsed}
        </div>
        <div
          className="grid w-full gap-1 rounded-xl border border-white/10 bg-[#0d0f15] p-2"
          style={{ gridTemplateColumns: `repeat(${nMines}, minmax(0, 1fr))` }}
        >
          {mines.map((row, y) =>
            row.map((isMine, x) => {
              const rev = revealed[y]?.[x];
              const flg = flagged[y]?.[x];
              const adj = rev && !isMine ? countAdj(y, x) : 0;
              return (
                <button
                  key={`${y}-${x}`}
                  type="button"
                  onClick={() => reveal(y, x)}
                  onContextMenu={(e) => toggleFlag(e, y, x)}
                  className={`flex aspect-square items-center justify-center rounded font-mono-num text-xs font-semibold transition cursor-pointer ${
                    rev
                      ? isMine
                        ? 'bg-rose-500/80 text-white'
                        : 'bg-white/[0.04] text-zinc-200'
                      : flg
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                      : 'bg-zinc-800 border border-white/[0.06] hover:bg-zinc-700'
                  }`}
                >
                  {rev ? (isMine ? '×' : adj || '') : flg ? '⚑' : ''}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (variant === 'flood') {
    const applyColor = (newColor: number) => {
      const startColor = floodGrid[0]?.[0];
      if (startColor === undefined || startColor === newColor || floodLeft <= 0) return;
      const next = floodGrid.map((r) => [...r]);
      const stack: [number, number][] = [[0, 0]];
      const seen = new Set<string>();
      while (stack.length) {
        const [y, x] = stack.pop()!;
        const key = `${y},${x}`;
        if (y < 0 || y >= 8 || x < 0 || x >= 8 || seen.has(key) || next[y][x] !== startColor) continue;
        seen.add(key);
        next[y][x] = newColor;
        stack.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
      }
      setFloodGrid(next);
      const left = floodLeft - 1;
      setFloodLeft(left);
      sfx.flip();
      if (next.every((r) => r.every((c) => c === newColor))) {
        onScore(20 - left);
        sfx.win();
        onFinish({ title: 'Board Unified', subtitle: `Solved in ${20 - left} moves.`, score: 20 - left, scoreLabel: `${20 - left} moves`, won: true });
      } else if (left <= 0) {
        sfx.lose();
        onFinish({ title: 'Out of Moves', subtitle: 'Could not unify the grid in 20 steps.', won: false });
      }
    };

    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Moves left: {floodLeft}</div>
        <div className="grid w-full grid-cols-8 gap-1 rounded-xl border border-white/10 bg-[#0d0f15] p-2">
          {floodGrid.flat().map((c, i) => (
            <div key={i} className="aspect-square rounded-sm transition-colors duration-200" style={{ backgroundColor: FLOOD_COLORS[c] }} />
          ))}
        </div>
        <div className="flex gap-2.5">
          {FLOOD_COLORS.map((hex, idx) => (
            <button
              key={hex}
              type="button"
              onClick={() => applyColor(idx)}
              className="h-10 w-10 rounded-full border-2 border-white/25 transition hover:scale-110 active:scale-95 cursor-pointer"
              style={{ backgroundColor: hex }}
              aria-label={`Color ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'nonogram') {
    const toggle = (y: number, x: number) => {
      const next = nono.map((r) => [...r]);
      next[y][x] = next[y][x] ? 0 : 1;
      setNono(next);
      sfx.click();
      if (JSON.stringify(next) === JSON.stringify(NONO_PUZZLE)) {
        sfx.win();
        onFinish({ title: 'Pattern Solved', subtitle: 'Exact match with the clues.', won: true });
      }
    };
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="grid grid-cols-6 gap-1.5">
          <div />
          {[0, 1, 2, 3, 4].map((x) => (
            <div key={x} className="flex h-10 items-end justify-center font-mono-num text-[11px] text-zinc-400">
              {getClues(NONO_PUZZLE.map((r) => r[x]))}
            </div>
          ))}
          {NONO_PUZZLE.map((row, y) => (
            <React.Fragment key={y}>
              <div className="flex w-10 items-center justify-end pr-1 font-mono-num text-[11px] text-zinc-400">
                {getClues(row)}
              </div>
              {row.map((_, x) => (
                <button
                  key={`${y}-${x}`}
                  type="button"
                  onClick={() => toggle(y, x)}
                  className={`h-11 w-11 rounded-md border transition cursor-pointer ${
                    nono[y]?.[x]
                      ? 'border-indigo-300/60 bg-indigo-500'
                      : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.09]'
                  }`}
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  // pipes rotation puzzle
  const rotate = (y: number, x: number) => {
    const next = pipes.map((r) => [...r]);
    next[y][x] = (next[y][x] + 1) % 4;
    setPipes(next);
    const nm = moves + 1;
    setMoves(nm);
    sfx.click();
    if (next.every((r) => r.every((v) => v % 2 === 0))) {
      onScore(nm);
      sfx.win();
      onFinish({ title: 'Circuit Aligned', subtitle: `Restored in ${nm} rotations.`, score: nm, scoreLabel: `${nm} moves`, won: true });
    }
  };
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <div className="font-mono-num text-sm text-zinc-200">Rotations: {moves}</div>
      <div className="grid w-full grid-cols-4 gap-2 rounded-xl border border-white/10 bg-[#0d0f15] p-3">
        {pipes.map((row, y) =>
          row.map((rot, x) => {
            const aligned = rot % 2 === 0;
            return (
              <button
                key={`${y}-${x}`}
                type="button"
                onClick={() => rotate(y, x)}
                className={`flex aspect-square items-center justify-center rounded-lg border transition cursor-pointer ${
                  aligned ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div
                  className={`h-2 w-10 rounded-full transition-transform duration-150 ${
                    aligned ? 'bg-emerald-400' : 'bg-zinc-500'
                  }`}
                  style={{ transform: `rotate(${rot * 90}deg)` }}
                />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
