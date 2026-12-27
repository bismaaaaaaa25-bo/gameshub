import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const SUDOKU_4_SOL = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];
const SUDOKU_4_MASK = [
  [1, 0, 3, 0],
  [0, 4, 0, 2],
  [2, 0, 0, 3],
  [0, 3, 2, 0],
];

const SUDOKU_6_SOL = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];
const SUDOKU_6_MASK = [
  [1, 0, 3, 0, 5, 0],
  [0, 5, 0, 1, 0, 3],
  [2, 0, 1, 0, 6, 0],
  [0, 6, 0, 2, 0, 1],
  [3, 0, 0, 6, 4, 0],
  [0, 4, 5, 0, 0, 2],
];

function toRoman(num: number): string {
  const map: [number, string][] = [
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = num;
  let out = '';
  for (const [v, s] of map) {
    while (n >= v) { out += s; n -= v; }
  }
  return out;
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

export const MathLogicFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // math_add | math_mix | math_mult | target_sum | sequence | highlow | prime | binary | roman | balance | percent | fraction | sudoku_4 | sudoku_6

  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState<string | number>(0);
  const [input, setInput] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [numA, setNumA] = useState(50);
  const [numB, setNumB] = useState(50);

  // Target sum
  const [targetVal, setTargetVal] = useState(24);
  const [pool, setPool] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);

  // Sudoku
  const [sudoku, setSudoku] = useState<number[][]>([]);

  const makeQuestion = () => {
    setInput('');
    if (variant === 'math_add') {
      const a = 2 + Math.floor(Math.random() * 28);
      const b = 2 + Math.floor(Math.random() * 28);
      setPrompt(`${a} + ${b} = ?`);
      setAnswer(a + b);
    } else if (variant === 'math_mult') {
      const a = 2 + Math.floor(Math.random() * 11);
      const b = 2 + Math.floor(Math.random() * 11);
      setPrompt(`${a} × ${b} = ?`);
      setAnswer(a * b);
    } else if (variant === 'math_mix') {
      const a = 4 + Math.floor(Math.random() * 18);
      const b = 2 + Math.floor(Math.random() * 12);
      const op = ['+', '−', '×'][Math.floor(Math.random() * 3)];
      setPrompt(`${a} ${op} ${b} = ?`);
      setAnswer(op === '+' ? a + b : op === '−' ? a - b : a * b);
    } else if (variant === 'sequence') {
      const start = 1 + Math.floor(Math.random() * 8);
      const step = 2 + Math.floor(Math.random() * 6);
      setPrompt(`${start}, ${start + step}, ${start + step * 2}, ${start + step * 3}, ?`);
      setAnswer(start + step * 4);
    } else if (variant === 'binary') {
      const n = 2 + Math.floor(Math.random() * 29);
      setPrompt(`Binary ${n.toString(2)} = ?`);
      setAnswer(n);
    } else if (variant === 'roman') {
      const n = 4 + Math.floor(Math.random() * 55);
      setPrompt(`Roman ${toRoman(n)} = ?`);
      setAnswer(n);
    } else if (variant === 'balance') {
      const a = 3 + Math.floor(Math.random() * 12);
      const b = 2 + Math.floor(Math.random() * 12);
      const c = 1 + Math.floor(Math.random() * (a + b - 2));
      setPrompt(`${a} + ${b} = ${c} + ?`);
      setAnswer(a + b - c);
    } else if (variant === 'percent') {
      const bases = [20, 40, 50, 80, 100, 120, 200];
      const pcts = [10, 20, 25, 50, 75];
      const base = bases[Math.floor(Math.random() * bases.length)];
      const pct = pcts[Math.floor(Math.random() * pcts.length)];
      setPrompt(`${pct}% of ${base} = ?`);
      setAnswer((base * pct) / 100);
    } else if (variant === 'fraction') {
      const a = 1 + Math.floor(Math.random() * 4);
      const b = a + 1 + Math.floor(Math.random() * 4);
      const val = a / b;
      const correct = `${a * 2}/${b * 2}`;
      const wrongs = [`${a + 1}/${b + 2}`, `${a * 2}/${b + 2}`, `${a}/${b + 1}`];
      setPrompt(`Which equals ${a}/${b}?`);
      setAnswer(correct);
      setOptions([correct, ...wrongs].sort(() => Math.random() - 0.5));
      void val;
    } else if (variant === 'prime') {
      const n = 7 + Math.floor(Math.random() * 60);
      setPrompt(`${n}`);
      setAnswer(isPrime(n) ? 'PRIME' : 'COMPOSITE');
    } else if (variant === 'highlow') {
      const a = 10 + Math.floor(Math.random() * 80);
      let b = 10 + Math.floor(Math.random() * 80);
      while (b === a) b = 10 + Math.floor(Math.random() * 80);
      setNumA(a);
      setNumB(b);
    } else if (variant === 'target_sum') {
      const vals = Array.from({ length: 6 }, () => 2 + Math.floor(Math.random() * 11));
      const sum = vals[0] + vals[1] + vals[2];
      setTargetVal(sum);
      setPool(vals.sort(() => Math.random() - 0.5));
      setPicked([]);
    }
  };

  useEffect(() => {
    setScore(0);
    setTimeLeft(30);
    if (variant === 'sudoku_4') {
      setSudoku(SUDOKU_4_MASK.map((r) => [...r]));
      onStatus('Fill digits 1–4 without repeats');
    } else if (variant === 'sudoku_6') {
      setSudoku(SUDOKU_6_MASK.map((r) => [...r]));
      onStatus('Fill digits 1–6 without repeats');
    } else {
      makeQuestion();
      onStatus('Beat the 30-second clock');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restartSignal, variant]);

  useEffect(() => {
    if (variant === 'sudoku_4' || variant === 'sudoku_6' || variant === 'target_sum') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          sfx.win();
          onFinish({ title: 'Time Up', subtitle: `Solved: ${score}`, score, won: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onFinish, score, variant]);

  if (variant === 'sudoku_4' || variant === 'sudoku_6') {
    const sol = variant === 'sudoku_4' ? SUDOKU_4_SOL : SUDOKU_6_SOL;
    const mask = variant === 'sudoku_4' ? SUDOKU_4_MASK : SUDOKU_6_MASK;
    const size = sol.length;
    const cycle = (r: number, c: number) => {
      if (mask[r][c] !== 0) return;
      const next = sudoku.map((row) => [...row]);
      next[r][c] = (next[r][c] % size) + 1;
      setSudoku(next);
      sfx.click();
      if (JSON.stringify(next) === JSON.stringify(sol)) {
        sfx.win();
        onFinish({ title: 'Sudoku Complete', subtitle: 'Every row and column balanced.', won: true });
      }
    };
    return (
      <div className="flex flex-col items-center gap-4">
        <div
          className="grid gap-1.5 rounded-xl border border-white/10 bg-[#0d0f15] p-3"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {sudoku.map((row, r) =>
            row.map((v, c) => {
              const fixed = mask[r][c] !== 0;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => cycle(r, c)}
                  className={`flex items-center justify-center rounded-lg border font-mono-num text-base font-semibold transition ${
                    size === 6 ? 'h-11 w-11' : 'h-14 w-14'
                  } ${
                    fixed
                      ? 'border-white/10 bg-white/[0.08] text-zinc-200 cursor-default'
                      : 'border-indigo-400/25 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/25 cursor-pointer'
                  }`}
                >
                  {v || ''}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (variant === 'target_sum') {
    const sum = picked.reduce((acc, idx) => acc + pool[idx], 0);
    const toggle = (idx: number) => {
      const next = picked.includes(idx) ? picked.filter((x) => x !== idx) : [...picked, idx];
      setPicked(next);
      sfx.click();
      const s = next.reduce((acc, i) => acc + pool[i], 0);
      if (s === targetVal) {
        const ns = score + 1;
        setScore(ns);
        onScore(ns);
        sfx.score();
        makeQuestion();
      }
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="font-mono-num text-xs text-zinc-400">Cleared: {score}</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-6 py-3 font-mono-num text-2xl text-white">
          Target: {targetVal} <span className="text-sm text-zinc-400">({sum})</span>
        </div>
        <div className="grid w-full grid-cols-3 gap-2">
          {pool.map((v, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              className={`h-16 rounded-xl border font-mono-num text-xl font-semibold transition cursor-pointer ${
                picked.includes(i)
                  ? 'border-indigo-400 bg-indigo-500/30 text-white'
                  : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'highlow') {
    const guess = (dir: 'high' | 'low') => {
      const ok = dir === 'high' ? numB > numA : numB < numA;
      if (ok) {
        const ns = score + 1;
        setScore(ns);
        onScore(ns);
        sfx.score();
      } else sfx.error();
      makeQuestion();
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-2">
        <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
          <span>Score: {score}</span>
          <span>{timeLeft}s</span>
        </div>
        <div className="font-mono-num text-5xl font-semibold text-white">{numA}</div>
        <div className="flex w-full gap-3">
          <button type="button" onClick={() => guess('high')} className="flex-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 py-3 text-sm font-medium text-emerald-100 hover:bg-emerald-500/25 cursor-pointer">
            Next Higher
          </button>
          <button type="button" onClick={() => guess('low')} className="flex-1 rounded-xl border border-rose-400/30 bg-rose-500/15 py-3 text-sm font-medium text-rose-100 hover:bg-rose-500/25 cursor-pointer">
            Next Lower
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'prime') {
    const pick = (val: 'PRIME' | 'COMPOSITE') => {
      if (val === answer) {
        const ns = score + 1;
        setScore(ns);
        onScore(ns);
        sfx.score();
      } else sfx.error();
      makeQuestion();
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-2">
        <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
          <span>Score: {score}</span>
          <span>{timeLeft}s</span>
        </div>
        <div className="font-mono-num text-5xl font-semibold text-white">{prompt}</div>
        <div className="flex w-full gap-3">
          <button type="button" onClick={() => pick('PRIME')} className="flex-1 rounded-xl border border-indigo-400/30 bg-indigo-500/15 py-3 text-sm font-medium text-indigo-100 hover:bg-indigo-500/25 cursor-pointer">
            Prime
          </button>
          <button type="button" onClick={() => pick('COMPOSITE')} className="flex-1 rounded-xl border border-white/15 bg-white/[0.05] py-3 text-sm font-medium text-zinc-200 hover:bg-white/10 cursor-pointer">
            Composite
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'fraction') {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-2">
        <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
          <span>Score: {score}</span>
          <span>{timeLeft}s</span>
        </div>
        <div className="font-display text-2xl text-white">{prompt}</div>
        <div className="grid w-full grid-cols-2 gap-2.5">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (opt === answer) {
                  const ns = score + 1;
                  setScore(ns);
                  onScore(ns);
                  sfx.score();
                } else sfx.error();
                makeQuestion();
              }}
              className="rounded-xl border border-white/10 bg-white/[0.04] py-3.5 font-mono-num text-base text-zinc-100 hover:bg-white/[0.1] cursor-pointer"
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Standard input math
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(input) === Number(answer)) {
      const ns = score + 1;
      setScore(ns);
      onScore(ns);
      sfx.score();
    } else sfx.error();
    makeQuestion();
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5 py-3">
      <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
        <span>Score: {score}</span>
        <span>{timeLeft}s</span>
      </div>
      <div className="rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 font-mono-num text-2xl font-semibold text-white">
        {prompt}
      </div>
      <form onSubmit={submit} className="flex w-full gap-2">
        <input
          type="number"
          inputMode="numeric"
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Answer..."
          className="flex-1 rounded-lg border border-white/15 bg-white/[0.05] px-4 py-3 font-mono-num text-base text-white outline-none focus:border-indigo-400"
        />
        <button type="submit" className="rounded-lg bg-indigo-500 px-5 text-sm font-medium text-white hover:bg-indigo-400 cursor-pointer">
          Submit
        </button>
      </form>
    </div>
  );
};
