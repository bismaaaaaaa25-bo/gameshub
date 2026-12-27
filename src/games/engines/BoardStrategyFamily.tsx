import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

function checkNInRow(board: string[][], row: number, col: number, target: number): boolean {
  const val = board[row]?.[col];
  if (!val) return false;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  return dirs.some(([dy, dx]) => {
    let count = 1;
    for (const s of [-1, 1]) {
      let y = row + dy * s, x = col + dx * s;
      while (board[y]?.[x] === val) { count++; y += dy * s; x += dx * s; }
    }
    return count >= target;
  });
}

function getReversiFlips(board: string[][], r: number, c: number, player: string): [number, number][] {
  if (board[r][c]) return [];
  const opp = player === 'B' ? 'W' : 'B';
  const flips: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dy && !dx) continue;
      const line: [number, number][] = [];
      let y = r + dy, x = c + dx;
      while (y >= 0 && y < 6 && x >= 0 && x < 6 && board[y][x] === opp) {
        line.push([y, x]);
        y += dy;
        x += dx;
      }
      if (line.length && y >= 0 && y < 6 && x >= 0 && x < 6 && board[y][x] === player) {
        flips.push(...line);
      }
    }
  }
  return flips;
}

export const BoardStrategyFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // ttt_2p | ttt_ai | ttt4_2p | gomoku_2p | gomoku_ai | connect_2p | connect_ai |
  // reversi_2p | reversi_ai | checkers_2p | checkers_ai | nim_2p | dots_2p | mancala_2p

  const vsAI = variant.endsWith('_ai');

  const [grid, setGrid] = useState<string[][]>([]);
  const [turn, setTurn] = useState('X');
  const [done, setDone] = useState(false);

  // Nim
  const [nimHeaps, setNimHeaps] = useState<number[]>([3, 5, 7]);
  const [nimTurn, setNimTurn] = useState<1 | 2>(1);

  // Dots & Boxes (4x4 dots = 3x3 boxes)
  const [hLines, setHLines] = useState<boolean[][]>([]);
  const [vLines, setVLines] = useState<boolean[][]>([]);
  const [boxes, setBoxes] = useState<number[][]>([]);
  const [dotsTurn, setDotsTurn] = useState<1 | 2>(1);

  // Mancala (0..5 P1, 6 P1 store, 7..12 P2, 13 P2 store)
  const [pits, setPits] = useState<number[]>([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  const [mancalaTurn, setMancalaTurn] = useState<1 | 2>(1);

  // Checkers selection
  const [selected, setSelected] = useState<[number, number] | null>(null);

  useEffect(() => {
    setDone(false);
    setSelected(null);

    if (variant.startsWith('ttt_')) {
      setGrid(Array.from({ length: 3 }, () => Array(3).fill('')));
      setTurn('X');
      onStatus("X's turn");
    } else if (variant === 'ttt4_2p') {
      setGrid(Array.from({ length: 4 }, () => Array(4).fill('')));
      setTurn('X');
      onStatus("X's turn · 4 in a row wins");
    } else if (variant.startsWith('gomoku_')) {
      setGrid(Array.from({ length: 9 }, () => Array(9).fill('')));
      setTurn('X');
      onStatus("X's turn · 5 in a row wins");
    } else if (variant.startsWith('connect_')) {
      setGrid(Array.from({ length: 6 }, () => Array(7).fill('')));
      setTurn('R');
      onStatus("Red's turn");
    } else if (variant.startsWith('reversi_')) {
      const b = Array.from({ length: 6 }, () => Array(6).fill(''));
      b[2][2] = 'W'; b[2][3] = 'B';
      b[3][2] = 'B'; b[3][3] = 'W';
      setGrid(b);
      setTurn('B');
      onStatus("Dark's turn");
    } else if (variant.startsWith('checkers_')) {
      const b = Array.from({ length: 6 }, () => Array(6).fill(''));
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) if ((r + c) % 2 === 1) b[r][c] = 'B';
      }
      for (let r = 4; r < 6; r++) {
        for (let c = 0; c < 6; c++) if ((r + c) % 2 === 1) b[r][c] = 'R';
      }
      setGrid(b);
      setTurn('R');
      onStatus("Red's turn · Tap a piece, then destination");
    } else if (variant === 'nim_2p') {
      setNimHeaps([3, 5, 7]);
      setNimTurn(1);
      onStatus('Take 1–3 stones · Last to take wins');
    } else if (variant === 'dots_2p') {
      setHLines(Array.from({ length: 4 }, () => Array(3).fill(false)));
      setVLines(Array.from({ length: 3 }, () => Array(4).fill(false)));
      setBoxes(Array.from({ length: 3 }, () => Array(3).fill(0)));
      setDotsTurn(1);
      onStatus('Player 1 to draw a line');
    } else if (variant === 'mancala_2p') {
      setPits([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
      setMancalaTurn(1);
      onStatus('Player 1: choose a bottom pit');
    }
  }, [onStatus, restartSignal, variant]);

  // Tic-Tac-Toe & Gomoku
  if (variant.startsWith('ttt') || variant.startsWith('gomoku_')) {
    const size = variant.startsWith('gomoku_') ? 9 : variant === 'ttt4_2p' ? 4 : 3;
    const needed = variant.startsWith('gomoku_') ? 5 : variant === 'ttt4_2p' ? 4 : 3;

    const place = (r: number, c: number, currentGrid: string[][], player: string) => {
      const next = currentGrid.map((row) => [...row]);
      next[r][c] = player;
      setGrid(next);
      sfx.pop();

      if (checkNInRow(next, r, c, needed)) {
        setDone(true);
        sfx.win();
        onScore(player === 'X' ? 1 : 0);
        onFinish({ title: `${player === 'X' ? 'X' : 'O'} Wins`, subtitle: `${needed} in a row connected.`, won: true });
        return true;
      }
      if (next.flat().every(Boolean)) {
        setDone(true);
        onFinish({ title: 'Draw', subtitle: 'The board is full.', won: false });
        return true;
      }
      return false;
    };

    const handleCell = (r: number, c: number) => {
      if (done || grid[r]?.[c]) return;
      const ended = place(r, c, grid, turn);
      if (ended) return;

      if (vsAI) {
        const after = grid.map((row) => [...row]);
        after[r][c] = 'X';
        setTurn('O');
        window.setTimeout(() => {
          const empties: [number, number][] = [];
          after.forEach((row, ry) => row.forEach((v, rx) => { if (!v) empties.push([ry, rx]); }));
          if (!empties.length) return;
          // Simple smart AI: win if possible, block if possible, else center/random
          let pick = empties[Math.floor(Math.random() * empties.length)];
          for (const [ry, rx] of empties) {
            after[ry][rx] = 'O';
            if (checkNInRow(after, ry, rx, needed)) { pick = [ry, rx]; after[ry][rx] = ''; break; }
            after[ry][rx] = '';
          }
          if (pick) {
            for (const [ry, rx] of empties) {
              after[ry][rx] = 'X';
              if (checkNInRow(after, ry, rx, needed)) { pick = [ry, rx]; after[ry][rx] = ''; break; }
              after[ry][rx] = '';
            }
          }
          const aiEnded = place(pick[0], pick[1], after, 'O');
          if (!aiEnded) { setTurn('X'); onStatus("X's turn"); }
        }, 320);
      } else {
        const nt = turn === 'X' ? 'O' : 'X';
        setTurn(nt);
        onStatus(`${nt}'s turn`);
      }
    };

    return (
      <div className="flex w-full flex-col items-center gap-4">
        <div className="text-xs font-medium text-zinc-300">{turn === 'X' ? 'X' : 'O'} to move · {needed} in a row</div>
        <div
          className="grid gap-1.5 rounded-xl border border-white/10 bg-[#0d0f15] p-2.5"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((val, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCell(r, c)}
                className={`flex items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] font-display font-semibold transition hover:bg-white/[0.08] cursor-pointer ${
                  size === 9 ? 'h-9 w-9 text-base' : size === 4 ? 'h-16 w-16 text-2xl' : 'h-20 w-20 text-3xl'
                } ${val === 'X' ? 'text-indigo-300' : 'text-emerald-300'}`}
              >
                {val}
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // Connect Four
  if (variant.startsWith('connect_')) {
    const dropIn = (col: number, board: string[][], player: string): { next: string[][]; row: number } | null => {
      let row = 5;
      while (row >= 0 && board[row][col]) row--;
      if (row < 0) return null;
      const next = board.map((r) => [...r]);
      next[row][col] = player;
      return { next, row };
    };

    const handleDrop = (col: number) => {
      if (done || (vsAI && turn === 'Y')) return;
      const res = dropIn(col, grid, turn);
      if (!res) return;
      setGrid(res.next);
      sfx.pop();
      if (checkNInRow(res.next, res.row, col, 4)) {
        setDone(true);
        sfx.win();
        onFinish({ title: `${turn === 'R' ? 'Red' : 'Yellow'} Wins`, subtitle: 'Four in a row.', won: true });
        return;
      }
      if (res.next.flat().every(Boolean)) {
        setDone(true);
        onFinish({ title: 'Draw', subtitle: 'Board filled.', won: false });
        return;
      }
      const nextP = turn === 'R' ? 'Y' : 'R';
      setTurn(nextP);
      onStatus(`${nextP === 'R' ? 'Red' : 'Yellow'}'s turn`);

      if (vsAI && nextP === 'Y') {
        window.setTimeout(() => {
          const valid = [0, 1, 2, 3, 4, 5, 6].filter((c) => !res.next[0][c]);
          if (!valid.length) return;
          let choice = valid[Math.floor(Math.random() * valid.length)];
          for (const c of valid) {
            const sim = dropIn(c, res.next, 'Y');
            if (sim && checkNInRow(sim.next, sim.row, c, 4)) { choice = c; break; }
          }
          const aiRes = dropIn(choice, res.next, 'Y');
          if (!aiRes) return;
          setGrid(aiRes.next);
          sfx.pop();
          if (checkNInRow(aiRes.next, aiRes.row, choice, 4)) {
            setDone(true);
            sfx.lose();
            onFinish({ title: 'AI Wins', subtitle: 'Four in a row connected.', won: false });
          } else {
            setTurn('R');
            onStatus("Red's turn");
          }
        }, 380);
      }
    };

    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        <div className="text-xs text-zinc-300">{turn === 'R' ? 'Red' : 'Yellow'} to drop</div>
        <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-white/10 bg-[#141a2b] p-2.5">
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => handleDrop(col)}
              className="flex flex-col gap-1.5 rounded-lg p-0.5 transition hover:bg-white/[0.06] cursor-pointer"
              aria-label={`Column ${col + 1}`}
            >
              {[0, 1, 2, 3, 4, 5].map((r) => {
                const v = grid[r]?.[col];
                return (
                  <span
                    key={r}
                    className={`h-9 w-9 rounded-full border border-white/10 transition-colors ${
                      v === 'R' ? 'bg-rose-400' : v === 'Y' ? 'bg-amber-300' : 'bg-[#0b0e16]'
                    }`}
                  />
                );
              })}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Reversi 6x6
  if (variant.startsWith('reversi_')) {
    const blackCount = grid.flat().filter((v) => v === 'B').length;
    const whiteCount = grid.flat().filter((v) => v === 'W').length;

    const applyMove = (board: string[][], r: number, c: number, player: string) => {
      const flips = getReversiFlips(board, r, c, player);
      const next = board.map((row) => [...row]);
      next[r][c] = player;
      flips.forEach(([fy, fx]) => { next[fy][fx] = player; });
      return next;
    };

    const getMoves = (board: string[][], player: string) => {
      const list: [number, number, number][] = [];
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const f = getReversiFlips(board, r, c, player);
          if (f.length) list.push([r, c, f.length]);
        }
      }
      return list;
    };

    const handleCell = (r: number, c: number) => {
      if (done || (vsAI && turn === 'W')) return;
      const flips = getReversiFlips(grid, r, c, turn);
      if (!flips.length) return;
      const next = applyMove(grid, r, c, turn);
      setGrid(next);
      sfx.flip();
      const opp = turn === 'B' ? 'W' : 'B';
      const oppMoves = getMoves(next, opp);
      const myMoves = getMoves(next, turn);

      if (!oppMoves.length && !myMoves.length) {
        const b = next.flat().filter((v) => v === 'B').length;
        const w = next.flat().filter((v) => v === 'W').length;
        setDone(true);
        sfx.win();
        onFinish({ title: b > w ? 'Dark Wins' : w > b ? 'Light Wins' : 'Draw', subtitle: `Dark ${b} – ${w} Light`, score: b, won: b >= w });
        return;
      }

      if (vsAI && opp === 'W' && oppMoves.length) {
        setTurn('W');
        window.setTimeout(() => {
          const best = oppMoves.sort((a, b) => b[2] - a[2])[0];
          const afterAI = applyMove(next, best[0], best[1], 'W');
          setGrid(afterAI);
          sfx.flip();
          setTurn('B');
          if (!getMoves(afterAI, 'B').length && !getMoves(afterAI, 'W').length) {
            const b = afterAI.flat().filter((v) => v === 'B').length;
            const w = afterAI.flat().filter((v) => v === 'W').length;
            setDone(true);
            onFinish({ title: b > w ? 'Dark Wins' : 'AI Wins', subtitle: `Dark ${b} – ${w} Light`, score: b, won: b > w });
          }
        }, 420);
      } else if (oppMoves.length) {
        setTurn(opp);
        onStatus(`${opp === 'B' ? 'Dark' : 'Light'}'s turn`);
      }
    };

    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="flex gap-5 font-mono-num text-xs text-zinc-300">
          <span>Dark: {blackCount}</span>
          <span>Light: {whiteCount}</span>
        </div>
        <div className="grid w-full grid-cols-6 gap-1 rounded-xl border border-white/10 bg-[#122620] p-2">
          {grid.map((row, r) =>
            row.map((v, c) => {
              const valid = !done && getReversiFlips(grid, r, c, turn).length > 0;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCell(r, c)}
                  className="flex aspect-square items-center justify-center rounded-md border border-white/[0.08] bg-emerald-950/50 cursor-pointer hover:bg-emerald-900/50"
                >
                  {v ? (
                    <span className={`h-7 w-7 rounded-full ${v === 'B' ? 'bg-zinc-950 border border-zinc-600' : 'bg-zinc-100'}`} />
                  ) : valid ? (
                    <span className="h-2 w-2 rounded-full bg-white/30" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Checkers 6x6
  if (variant.startsWith('checkers_')) {
    const runAICheckers = (board: string[][]) => {
      const jumps: [number, number, number, number][] = [];
      const steps: [number, number, number, number][] = [];
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          if (board[r][c] !== 'B') continue;
          for (const dc of [-1, 1]) {
            if (r + 1 < 6 && c + dc >= 0 && c + dc < 6 && board[r + 1][c + dc] === '') {
              steps.push([r, c, r + 1, c + dc]);
            }
            if (
              r + 2 < 6 &&
              c + dc * 2 >= 0 &&
              c + dc * 2 < 6 &&
              board[r + 1][c + dc] === 'R' &&
              board[r + 2][c + dc * 2] === ''
            ) {
              jumps.push([r, c, r + 2, c + dc * 2]);
            }
          }
        }
      }
      const list = jumps.length ? jumps : steps;
      if (!list.length) {
        setDone(true);
        sfx.win();
        onFinish({ title: 'Red Wins', subtitle: 'Dark has no legal moves.', won: true });
        return;
      }
      const [sr, sc, r, c] = list[Math.floor(Math.random() * list.length)];
      const next = board.map((row) => [...row]);
      next[r][c] = 'B';
      next[sr][sc] = '';
      if (Math.abs(r - sr) === 2) {
        next[sr + 1][(sc + c) / 2] = '';
        sfx.score();
      } else {
        sfx.move();
      }
      setGrid(next);
      if (!next.flat().includes('R')) {
        setDone(true);
        sfx.lose();
        onFinish({ title: 'AI Wins', subtitle: 'All Red pieces captured.', won: false });
        return;
      }
      setTurn('R');
      onStatus("Red's turn");
    };

    const handleTap = (r: number, c: number) => {
      if (done || (vsAI && turn === 'B')) return;
      const cell = grid[r]?.[c];
      if (cell === turn) {
        setSelected([r, c]);
        sfx.click();
        return;
      }
      if (!selected) return;
      const [sr, sc] = selected;
      const dr = r - sr;
      const dc = c - sc;
      const dir = turn === 'R' ? -1 : 1;
      const opp = turn === 'R' ? 'B' : 'R';

      if (cell === '' && dr === dir && Math.abs(dc) === 1) {
        const next = grid.map((row) => [...row]);
        next[r][c] = turn;
        next[sr][sc] = '';
        setGrid(next);
        setSelected(null);
        sfx.move();
        setTurn(opp);
        onStatus(`${opp === 'R' ? 'Red' : 'Dark'}'s turn`);
        if (vsAI && opp === 'B') {
          window.setTimeout(() => runAICheckers(next), 380);
        }
      } else if (cell === '' && dr === dir * 2 && Math.abs(dc) === 2 && grid[sr + dir][sc + dc / 2] === opp) {
        const next = grid.map((row) => [...row]);
        next[r][c] = turn;
        next[sr][sc] = '';
        next[sr + dir][sc + dc / 2] = '';
        setGrid(next);
        setSelected(null);
        sfx.score();
        if (!next.flat().includes(opp)) {
          setDone(true);
          sfx.win();
          onFinish({ title: `${turn === 'R' ? 'Red' : 'Dark'} Wins`, subtitle: 'All opponent pieces captured.', won: true });
          return;
        }
        setTurn(opp);
        onStatus(`${opp === 'R' ? 'Red' : 'Dark'}'s turn`);
        if (vsAI && opp === 'B') {
          window.setTimeout(() => runAICheckers(next), 380);
        }
      }
    };

    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="text-xs text-zinc-300">{turn === 'R' ? 'Red (moves up)' : 'Dark (moves down)'}</div>
        <div className="grid w-full grid-cols-6 overflow-hidden rounded-xl border border-white/10">
          {grid.map((row, r) =>
            row.map((v, c) => {
              const darkSq = (r + c) % 2 === 1;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleTap(r, c)}
                  className={`flex aspect-square items-center justify-center cursor-pointer ${
                    darkSq ? 'bg-zinc-800/80' : 'bg-zinc-900/40'
                  } ${isSel ? 'ring-2 ring-inset ring-indigo-400' : ''}`}
                >
                  {v && (
                    <span className={`h-7 w-7 rounded-full border-2 ${v === 'R' ? 'bg-rose-400 border-rose-200' : 'bg-zinc-950 border-zinc-500'}`} />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Mini Nim
  if (variant === 'nim_2p') {
    const take = (heapIdx: number, count: number) => {
      if (nimHeaps[heapIdx] < count) return;
      const next = [...nimHeaps];
      next[heapIdx] -= count;
      setNimHeaps(next);
      sfx.pop();
      if (next.every((h) => h === 0)) {
        sfx.win();
        onFinish({ title: `Player ${nimTurn} Wins`, subtitle: 'Took the final stone.', won: true });
      } else {
        setNimTurn(nimTurn === 1 ? 2 : 1);
      }
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="text-xs font-medium text-zinc-300">Player {nimTurn}'s turn · Remove 1–3 stones from one row</div>
        <div className="flex w-full flex-col gap-3">
          {nimHeaps.map((count, i) => (
            <div key={i} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: count }).map((_, s) => (
                  <span key={s} className="h-4 w-4 rounded-full bg-indigo-400" />
                ))}
                {count === 0 && <span className="text-xs text-zinc-500">Empty</span>}
              </div>
              <div className="flex gap-1.5 shrink-0">
                {[1, 2, 3].map((k) => (
                  <button
                    key={k}
                    type="button"
                    disabled={count < k}
                    onClick={() => take(i, k)}
                    className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs text-zinc-200 disabled:opacity-25 hover:bg-indigo-500/30 cursor-pointer"
                  >
                    −{k}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Dots & Boxes
  if (variant === 'dots_2p') {
    const p1 = boxes.flat().filter((v) => v === 1).length;
    const p2 = boxes.flat().filter((v) => v === 2).length;

    const claim = (type: 'h' | 'v', r: number, c: number) => {
      if (type === 'h' && hLines[r]?.[c]) return;
      if (type === 'v' && vLines[r]?.[c]) return;
      const nh = hLines.map((row) => [...row]);
      const nv = vLines.map((row) => [...row]);
      const nb = boxes.map((row) => [...row]);
      if (type === 'h') nh[r][c] = true;
      else nv[r][c] = true;

      let scored = false;
      for (let br = 0; br < 3; br++) {
        for (let bc = 0; bc < 3; bc++) {
          if (!nb[br][bc] && nh[br][bc] && nh[br + 1][bc] && nv[br][bc] && nv[br][bc + 1]) {
            nb[br][bc] = dotsTurn;
            scored = true;
          }
        }
      }
      setHLines(nh);
      setVLines(nv);
      setBoxes(nb);
      if (scored) sfx.score();
      else {
        sfx.click();
        setDotsTurn(dotsTurn === 1 ? 2 : 1);
      }

      if (nb.flat().every((v) => v > 0)) {
        const s1 = nb.flat().filter((v) => v === 1).length;
        const s2 = nb.flat().filter((v) => v === 2).length;
        sfx.win();
        onFinish({ title: s1 > s2 ? 'Player 1 Wins' : 'Player 2 Wins', subtitle: `Score ${s1} – ${s2}`, won: true });
      }
    };

    return (
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-6 font-mono-num text-xs text-zinc-300">
          <span className={dotsTurn === 1 ? 'text-indigo-300 font-semibold' : ''}>P1: {p1}</span>
          <span className={dotsTurn === 2 ? 'text-emerald-300 font-semibold' : ''}>P2: {p2}</span>
        </div>
        <div className="flex flex-col items-center rounded-xl border border-white/10 bg-[#0d0f15] p-5">
          {[0, 1, 2, 3].map((r) => (
            <React.Fragment key={r}>
              <div className="flex items-center">
                {[0, 1, 2, 3].map((c) => (
                  <React.Fragment key={c}>
                    <span className="h-3 w-3 rounded-full bg-zinc-200" />
                    {c < 3 && (
                      <button
                        type="button"
                        onClick={() => claim('h', r, c)}
                        className={`h-2.5 w-14 rounded-full transition cursor-pointer ${
                          hLines[r]?.[c] ? 'bg-indigo-400' : 'bg-white/[0.08] hover:bg-white/25'
                        }`}
                        aria-label={`Horizontal line ${r},${c}`}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
              {r < 3 && (
                <div className="flex items-center">
                  {[0, 1, 2, 3].map((c) => (
                    <React.Fragment key={c}>
                      <button
                        type="button"
                        onClick={() => claim('v', r, c)}
                        className={`h-14 w-2.5 rounded-full transition cursor-pointer ${
                          vLines[r]?.[c] ? 'bg-indigo-400' : 'bg-white/[0.08] hover:bg-white/25'
                        }`}
                        aria-label={`Vertical line ${r},${c}`}
                      />
                      {c < 3 && (
                        <div
                          className={`mx-[1px] flex h-14 w-14 items-center justify-center rounded-md text-xs font-semibold ${
                            boxes[r]?.[c] === 1
                              ? 'bg-indigo-500/25 text-indigo-200'
                              : boxes[r]?.[c] === 2
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : ''
                          }`}
                        >
                          {boxes[r]?.[c] ? `P${boxes[r][c]}` : ''}
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  // Mancala
  const sow = (idx: number) => {
    if (mancalaTurn === 1 && (idx < 0 || idx > 5)) return;
    if (mancalaTurn === 2 && (idx < 7 || idx > 12)) return;
    if (!pits[idx]) return;
    const next = [...pits];
    let stones = next[idx];
    next[idx] = 0;
    let cur = idx;
    while (stones > 0) {
      cur = (cur + 1) % 14;
      if (mancalaTurn === 1 && cur === 13) continue;
      if (mancalaTurn === 2 && cur === 6) continue;
      next[cur]++;
      stones--;
    }
    sfx.pop();
    const extraTurn = (mancalaTurn === 1 && cur === 6) || (mancalaTurn === 2 && cur === 13);
    setPits(next);

    const p1Empty = next.slice(0, 6).every((v) => v === 0);
    const p2Empty = next.slice(7, 13).every((v) => v === 0);
    if (p1Empty || p2Empty) {
      const s1 = next[6] + next.slice(0, 6).reduce((a, b) => a + b, 0);
      const s2 = next[13] + next.slice(7, 13).reduce((a, b) => a + b, 0);
      sfx.win();
      onFinish({ title: s1 > s2 ? 'Player 1 Wins' : s2 > s1 ? 'Player 2 Wins' : 'Draw', subtitle: `Score ${s1} – ${s2}`, won: true });
      return;
    }
    if (!extraTurn) {
      const nt = mancalaTurn === 1 ? 2 : 1;
      setMancalaTurn(nt);
      onStatus(`Player ${nt}'s turn`);
    } else {
      onStatus(`Player ${mancalaTurn} gets an extra turn`);
    }
  };

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-3">
      <div className="text-xs text-zinc-300">Player {mancalaTurn}'s turn</div>
      <div className="flex w-full items-center gap-2 rounded-2xl border border-white/10 bg-[#0d0f15] p-3">
        <div className="flex h-28 w-14 flex-col items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/20 font-mono-num text-lg font-semibold text-emerald-200">
          {pits[13]}
          <span className="text-[10px] font-normal text-emerald-300/70">P2</span>
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className="grid grid-cols-6 gap-1.5">
            {[12, 11, 10, 9, 8, 7].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => sow(i)}
                disabled={mancalaTurn !== 2 || pits[i] === 0}
                className="h-12 rounded-lg border border-white/10 bg-white/[0.04] font-mono-num text-sm text-zinc-100 disabled:opacity-40 hover:bg-emerald-500/20 cursor-pointer"
              >
                {pits[i]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => sow(i)}
                disabled={mancalaTurn !== 1 || pits[i] === 0}
                className="h-12 rounded-lg border border-white/10 bg-white/[0.04] font-mono-num text-sm text-zinc-100 disabled:opacity-40 hover:bg-indigo-500/20 cursor-pointer"
              >
                {pits[i]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex h-28 w-14 flex-col items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-400/20 font-mono-num text-lg font-semibold text-indigo-200">
          {pits[6]}
          <span className="text-[10px] font-normal text-indigo-300/70">P1</span>
        </div>
      </div>
    </div>
  );
};
