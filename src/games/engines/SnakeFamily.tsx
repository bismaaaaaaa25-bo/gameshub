import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

interface Pt {
  x: number;
  y: number;
}

const GRID = 20;

const MAZE_WALLS: Pt[] = [
  { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 5, y: 6 },
  { x: 14, y: 5 }, { x: 13, y: 5 }, { x: 12, y: 5 }, { x: 14, y: 6 },
  { x: 5, y: 14 }, { x: 6, y: 14 }, { x: 7, y: 14 }, { x: 5, y: 13 },
  { x: 14, y: 14 }, { x: 13, y: 14 }, { x: 12, y: 14 }, { x: 14, y: 13 },
  { x: 9, y: 9 }, { x: 10, y: 9 }, { x: 9, y: 10 }, { x: 10, y: 10 },
];

export const SnakeFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant; // classic | wrap | maze | turbo | twin | tron
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const stateRef = useRef<{
    done: boolean;
    dir: Pt;
    nextDir: Pt;
    snake: Pt[];
    foods: Pt[];
    score: number;
    // Tron
    p1: Pt;
    p1Dir: Pt;
    p1Next: Pt;
    p2: Pt;
    p2Dir: Pt;
    p2Next: Pt;
    occupied: Set<string>;
    p1Wins: number;
    p2Wins: number;
  } | null>(null);

  const isTron = variant === 'tron';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const walls = variant === 'maze' ? MAZE_WALLS : [];
    const wallSet = new Set(walls.map((w) => `${w.x},${w.y}`));

    const spawnFood = (snake: Pt[], existing: Pt[]): Pt => {
      let pt: Pt;
      let guard = 0;
      do {
        pt = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
        guard++;
      } while (
        guard < 500 &&
        (snake.some((s) => s.x === pt.x && s.y === pt.y) ||
          existing.some((e) => e.x === pt.x && e.y === pt.y) ||
          wallSet.has(`${pt.x},${pt.y}`))
      );
      return pt;
    };

    if (isTron) {
      const occ = new Set<string>();
      const p1 = { x: 4, y: 10 };
      const p2 = { x: 15, y: 10 };
      occ.add(`${p1.x},${p1.y}`);
      occ.add(`${p2.x},${p2.y}`);
      stateRef.current = {
        done: false,
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        snake: [],
        foods: [],
        score: 0,
        p1,
        p1Dir: { x: 1, y: 0 },
        p1Next: { x: 1, y: 0 },
        p2,
        p2Dir: { x: -1, y: 0 },
        p2Next: { x: -1, y: 0 },
        occupied: occ,
        p1Wins: 0,
        p2Wins: 0,
      };
      onStatus('P1: WASD · P2: Arrows');
      setScore(0);
      setP2Score(0);
    } else {
      const startSnake = [
        { x: 4, y: 10 },
        { x: 3, y: 10 },
        { x: 2, y: 10 },
      ];
      const f1 = spawnFood(startSnake, []);
      const foods = variant === 'twin' ? [f1, spawnFood(startSnake, [f1])] : [f1];
      stateRef.current = {
        done: false,
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        snake: startSnake,
        foods,
        score: 0,
        p1: { x: 0, y: 0 },
        p1Dir: { x: 1, y: 0 },
        p1Next: { x: 1, y: 0 },
        p2: { x: 0, y: 0 },
        p2Dir: { x: -1, y: 0 },
        p2Next: { x: -1, y: 0 },
        occupied: new Set(),
        p1Wins: 0,
        p2Wins: 0,
      };
      onStatus('Score 0');
      setScore(0);
      onScore(0);
    }

    const size = canvas.width;
    const cell = size / GRID;
    const accent = game.accent;

    const drawGridBg = () => {
      ctx.fillStyle = '#0d0f15';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(size, i * cell);
        ctx.stroke();
      }
    };

    const drawSnakeFrame = () => {
      const st = stateRef.current;
      if (!st) return;
      drawGridBg();

      // Walls
      ctx.fillStyle = '#2b3042';
      walls.forEach((w) => {
        ctx.beginPath();
        ctx.roundRect(w.x * cell + 2, w.y * cell + 2, cell - 4, cell - 4, 4);
        ctx.fill();
      });

      // Foods
      st.foods.forEach((f, idx) => {
        ctx.fillStyle = idx === 1 ? '#fbbf24' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(f.x * cell + cell / 2, f.y * cell + cell / 2, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
      });

      // Snake
      st.snake.forEach((seg, i) => {
        const isHead = i === 0;
        ctx.fillStyle = isHead ? '#f8fafc' : accent;
        ctx.globalAlpha = isHead ? 1 : Math.max(0.35, 1 - i * 0.03);
        ctx.beginPath();
        ctx.roundRect(
          seg.x * cell + 2,
          seg.y * cell + 2,
          cell - 4,
          cell - 4,
          isHead ? 6 : 4
        );
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };

    const drawTronFrame = () => {
      const st = stateRef.current;
      if (!st) return;
      // Only initialize clear once
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(st.p1.x * cell + 2, st.p1.y * cell + 2, cell - 4, cell - 4, 3);
      ctx.fill();

      ctx.fillStyle = '#818cf8';
      ctx.fillRect(st.p1.x * cell + 3, st.p1.y * cell + 3, cell - 6, cell - 6);

      ctx.fillStyle = '#34d399';
      ctx.fillRect(st.p2.x * cell + 3, st.p2.y * cell + 3, cell - 6, cell - 6);
    };

    if (isTron) {
      drawGridBg();
      drawTronFrame();
    } else {
      drawSnakeFrame();
    }

    const tickMs = variant === 'turbo' ? 80 : isTron ? 95 : 125;

    const timer = window.setInterval(() => {
      const st = stateRef.current;
      if (!st || st.done) return;

      if (isTron) {
        st.p1Dir = st.p1Next;
        st.p2Dir = st.p2Next;
        const np1 = { x: st.p1.x + st.p1Dir.x, y: st.p1.y + st.p1Dir.y };
        const np2 = { x: st.p2.x + st.p2Dir.x, y: st.p2.y + st.p2Dir.y };

        const p1Dead =
          np1.x < 0 ||
          np1.y < 0 ||
          np1.x >= GRID ||
          np1.y >= GRID ||
          st.occupied.has(`${np1.x},${np1.y}`);
        const p2Dead =
          np2.x < 0 ||
          np2.y < 0 ||
          np2.x >= GRID ||
          np2.y >= GRID ||
          st.occupied.has(`${np2.x},${np2.y}`);
        const headOn = np1.x === np2.x && np1.y === np2.y;

        if (p1Dead || p2Dead || headOn) {
          st.done = true;
          sfx.hit();
          if (headOn || (p1Dead && p2Dead)) {
            onFinish({ title: 'Double Crash', subtitle: 'Both lightcycles collided at once.', won: false });
          } else if (p1Dead) {
            setP2Score((s) => s + 1);
            sfx.win();
            onFinish({ title: 'Player 2 Wins', subtitle: 'Player 1 hit a trail or boundary.', won: true });
          } else {
            setScore((s) => s + 1);
            sfx.win();
            onFinish({ title: 'Player 1 Wins', subtitle: 'Player 2 hit a trail or boundary.', won: true });
          }
          return;
        }

        // Paint trails before moving heads
        ctx.fillStyle = '#818cf8';
        ctx.fillRect(st.p1.x * cell + 2, st.p1.y * cell + 2, cell - 4, cell - 4);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(st.p2.x * cell + 2, st.p2.y * cell + 2, cell - 4, cell - 4);

        st.p1 = np1;
        st.p2 = np2;
        st.occupied.add(`${np1.x},${np1.y}`);
        st.occupied.add(`${np2.x},${np2.y}`);

        ctx.fillStyle = '#e0e7ff';
        ctx.fillRect(np1.x * cell + 2, np1.y * cell + 2, cell - 4, cell - 4);
        ctx.fillStyle = '#d1fae5';
        ctx.fillRect(np2.x * cell + 2, np2.y * cell + 2, cell - 4, cell - 4);
        return;
      }

      st.dir = st.nextDir;
      let hx = st.snake[0].x + st.dir.x;
      let hy = st.snake[0].y + st.dir.y;

      if (variant === 'wrap') {
        hx = (hx + GRID) % GRID;
        hy = (hy + GRID) % GRID;
      } else if (hx < 0 || hy < 0 || hx >= GRID || hy >= GRID || wallSet.has(`${hx},${hy}`)) {
        st.done = true;
        sfx.lose();
        onFinish({ title: 'Game Over', subtitle: `Final length: ${st.snake.length}`, score: st.score, won: false });
        return;
      }

      const foodIdx = st.foods.findIndex((f) => f.x === hx && f.y === hy);
      const bodyToCheck = foodIdx >= 0 ? st.snake : st.snake.slice(0, -1);
      if (bodyToCheck.some((seg) => seg.x === hx && seg.y === hy)) {
        st.done = true;
        sfx.lose();
        onFinish({ title: 'Game Over', subtitle: 'You collided with yourself.', score: st.score, won: false });
        return;
      }

      st.snake.unshift({ x: hx, y: hy });
      if (foodIdx >= 0) {
        st.score += foodIdx === 1 ? 2 : 1;
        setScore(st.score);
        onScore(st.score);
        onStatus(`Score ${st.score}`);
        sfx.score();
        const others = st.foods.filter((_, i) => i !== foodIdx);
        st.foods.splice(foodIdx, 1, spawnFood(st.snake, others));
      } else {
        st.snake.pop();
      }
      drawSnakeFrame();
    }, tickMs);

    const onKey = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (!st || st.done) return;

      if (isTron) {
        const k = e.key.toLowerCase();
        if (k === 'w' && st.p1Dir.y !== 1) st.p1Next = { x: 0, y: -1 };
        else if (k === 's' && st.p1Dir.y !== -1) st.p1Next = { x: 0, y: 1 };
        else if (k === 'a' && st.p1Dir.x !== 1) st.p1Next = { x: -1, y: 0 };
        else if (k === 'd' && st.p1Dir.x !== -1) st.p1Next = { x: 1, y: 0 };
        else if (e.key === 'ArrowUp' && st.p2Dir.y !== 1) { e.preventDefault(); st.p2Next = { x: 0, y: -1 }; }
        else if (e.key === 'ArrowDown' && st.p2Dir.y !== -1) { e.preventDefault(); st.p2Next = { x: 0, y: 1 }; }
        else if (e.key === 'ArrowLeft' && st.p2Dir.x !== 1) { e.preventDefault(); st.p2Next = { x: -1, y: 0 }; }
        else if (e.key === 'ArrowRight' && st.p2Dir.x !== -1) { e.preventDefault(); st.p2Next = { x: 1, y: 0 }; }
        return;
      }

      const map: Record<string, Pt> = {
        ArrowUp: { x: 0, y: -1 },
        w: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        s: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        a: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        d: { x: 1, y: 0 },
      };
      const nd = map[e.key] || map[e.key.toLowerCase()];
      if (nd) {
        e.preventDefault();
        if (nd.x !== -st.dir.x || nd.y !== -st.dir.y) {
          st.nextDir = nd;
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [game.accent, isTron, onFinish, onScore, onStatus, restartSignal, variant]);

  const turn = (dx: number, dy: number) => {
    const st = stateRef.current;
    if (!st || st.done || isTron) return;
    if (dx !== -st.dir.x || dy !== -st.dir.y) {
      st.nextDir = { x: dx, y: dy };
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex items-center gap-6 text-xs text-zinc-400">
        {isTron ? (
          <>
            <span className="text-indigo-300 font-medium">P1 (WASD) · {score}</span>
            <span className="text-zinc-600">vs</span>
            <span className="text-emerald-300 font-medium">P2 (Arrows) · {p2Score}</span>
          </>
        ) : (
          <span className="font-mono-num text-sm text-zinc-200">Score: {score}</span>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={420}
        height={420}
        className="w-full max-w-[380px] aspect-square rounded-xl border border-white/[0.08] bg-[#0d0f15] touch-game"
      />

      {!isTron && (
        <div className="grid grid-cols-3 gap-1.5 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => turn(0, -1)}
            className="h-11 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-sm text-zinc-200 active:bg-white/15"
          >
            ↑
          </button>
          <div />
          <button
            type="button"
            onClick={() => turn(-1, 0)}
            className="h-11 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-sm text-zinc-200 active:bg-white/15"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => turn(0, 1)}
            className="h-11 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-sm text-zinc-200 active:bg-white/15"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => turn(1, 0)}
            className="h-11 w-12 rounded-lg border border-white/10 bg-white/[0.05] text-sm text-zinc-200 active:bg-white/15"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
};
