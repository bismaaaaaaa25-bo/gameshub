import React, { useEffect, useRef, useState } from 'react';
import { playTone, sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export const RhythmCreativeFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // piano | rhythm | pixel_draw | drum_pad | drag_race | tug_2p | tank_2p | slingshot | color_mix | ear_train

  const [score, setScore] = useState(0);
  // Piano Tiles
  const [pianoRows, setPianoRows] = useState<number[]>([]);
  // Pixel Painter
  const DRAW_COLS = ['#0d0f15', '#818cf8', '#34d399', '#fbbf24', '#f43f5e', '#f8fafc'];
  const [pixels, setPixels] = useState<string[]>([]);
  const [brush, setBrush] = useState('#818cf8');
  const [mirror, setMirror] = useState(true);
  // Drum Pad (4 rows x 8 steps)
  const [steps, setSteps] = useState<boolean[][]>(() =>
    Array.from({ length: 4 }, () => Array(8).fill(false))
  );
  const [playingBeat, setPlayingBeat] = useState(false);
  const [curStep, setCurStep] = useState(0);
  // Drag race
  const [raceLight, setRaceLight] = useState(0);
  const [raceX, setRaceX] = useState(0);
  // Tug 2P
  const [rope, setRope] = useState(50);
  // Tank 2P
  const [tankTurn, setTankTurn] = useState<1 | 2>(1);
  const [t1Hp, setT1Hp] = useState(3);
  const [t2Hp, setT2Hp] = useState(3);
  const [shotAngle, setShotAngle] = useState(45);
  // Color Mixer
  const [targetRgb, setTargetRgb] = useState([120, 180, 210]);
  const [myRgb, setMyRgb] = useState([100, 100, 100]);
  // Ear Trainer
  const [earTarget, setEarTarget] = useState(0);
  // Rhythm lane
  const [beatPos, setBeatPos] = useState(0);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setScore(0);
    setRope(50);
    setRaceLight(0);
    setRaceX(0);
    setT1Hp(3);
    setT2Hp(3);
    setTankTurn(1);

    if (variant === 'piano') {
      setPianoRows(Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)));
      onStatus('Tap the highlighted black keys in order');
    } else if (variant === 'pixel_draw') {
      setPixels(Array(64).fill('#0d0f15'));
      onStatus('Create symmetrical pixel art in the 8×8 canvas');
    } else if (variant === 'drum_pad') {
      setPlayingBeat(false);
      onStatus('Toggle beats and press Play Groove');
    } else if (variant === 'drag_race') {
      onStatus('Wait for green light, then tap Launch!');
      const t1 = window.setTimeout(() => setRaceLight(1), 800);
      const t2 = window.setTimeout(() => setRaceLight(2), 1600);
      const t3 = window.setTimeout(() => setRaceLight(3), 2400 + Math.random() * 800);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    } else if (variant === 'tug_2p') {
      onStatus('P1: A key · P2: L key · Pull knot to your edge');
    } else if (variant === 'tank_2p') {
      onStatus('Adjust elevation & fire shells to deplete rival armor');
    } else if (variant === 'color_mix') {
      setTargetRgb([Math.floor(40 + Math.random() * 190), Math.floor(40 + Math.random() * 190), Math.floor(40 + Math.random() * 190)]);
      setMyRgb([128, 128, 128]);
      onStatus('Blend RGB channels to match the top swatch');
    } else if (variant === 'ear_train') {
      const idx = Math.floor(Math.random() * 5);
      setEarTarget(idx);
      onStatus('Listen to the tone, then pick its matching key');
    } else {
      onStatus('Tap when the pulse aligns with the target bar');
    }
  }, [onStatus, restartSignal, variant]);

  useEffect(() => {
    if (variant !== 'drum_pad' || !playingBeat) return;
    const t = window.setInterval(() => {
      setCurStep((s) => {
        const next = (s + 1) % 8;
        if (steps[0][next]) playTone(110, 0.12, 'triangle', 0.08, 48);
        if (steps[1][next]) playTone(220, 0.08, 'square', 0.03, 120);
        if (steps[2][next]) playTone(880, 0.04, 'sawtooth', 0.015, 420);
        if (steps[3][next]) playTone(PENTA[next % PENTA.length], 0.14, 'sine', 0.04);
        return next;
      });
    }, 180);
    return () => clearInterval(t);
  }, [playingBeat, steps, variant]);

  useEffect(() => {
    if (variant !== 'rhythm' && variant !== 'slingshot') return;
    let dir = 1;
    let p = 0;
    const t = window.setInterval(() => {
      p += dir * 3.6;
      if (p >= 100 || p <= 0) dir *= -1;
      setBeatPos(Math.max(0, Math.min(100, p)));
    }, 24);
    timerRef.current = t;
    return () => clearInterval(t);
  }, [variant, restartSignal]);

  useEffect(() => {
    if (variant !== 'tug_2p') return;
    let finished = false;
    const onKey = (e: KeyboardEvent) => {
      if (finished || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k !== 'a' && k !== 'l') return;
      const dir = k === 'a' ? -1 : 1;
      sfx.pop();
      setRope((prev) => {
        if (prev <= 0 || prev >= 100) return prev;
        const next = Math.max(0, Math.min(100, prev + dir * 5));
        if (next <= 0) {
          finished = true;
          sfx.win();
          onFinish({ title: 'Player 1 Wins', subtitle: 'Pulled past the line!', won: true });
        } else if (next >= 100) {
          finished = true;
          sfx.win();
          onFinish({ title: 'Player 2 Wins', subtitle: 'Pulled past the line!', won: true });
        }
        return next;
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onFinish, restartSignal, variant]);

  if (variant === 'piano') {
    const tap = (rIdx: number, col: number) => {
      if (rIdx !== pianoRows.length - 1) return;
      if (col === pianoRows[rIdx]) {
        playTone(PENTA[score % PENTA.length], 0.16, 'triangle', 0.06);
        const ns = score + 1;
        setScore(ns); onScore(ns);
        setPianoRows([Math.floor(Math.random() * 4), ...pianoRows.slice(0, -1)]);
      } else {
        sfx.lose();
        onFinish({ title: 'Missed Note', subtitle: `Played ${score} notes.`, score, won: false });
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="font-mono-num text-sm text-zinc-200">Notes: {score}</div>
        <div className="grid w-full grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#0b0d14] p-1.5">
          {pianoRows.map((targetCol, rIdx) =>
            [0, 1, 2, 3].map((col) => {
              const isActive = col === targetCol;
              const isBottom = rIdx === pianoRows.length - 1;
              return (
                <button
                  key={`${rIdx}-${col}`}
                  type="button"
                  onClick={() => tap(rIdx, col)}
                  className={`h-14 rounded-md transition cursor-pointer ${
                    isActive
                      ? isBottom
                        ? 'bg-indigo-400 shadow-md shadow-indigo-500/30'
                        : 'bg-zinc-200'
                      : 'bg-white/[0.04]'
                  }`}
                />
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (variant === 'pixel_draw') {
    const paint = (i: number) => {
      const next = [...pixels];
      next[i] = brush;
      if (mirror) {
        const r = Math.floor(i / 8), c = i % 8;
        next[r * 8 + (7 - c)] = brush;
      }
      setPixels(next); sfx.click();
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="flex items-center gap-2">
          {DRAW_COLS.map((c) => (
            <button key={c} type="button" onClick={() => setBrush(c)} className={`h-7 w-7 rounded-full border-2 cursor-pointer ${brush === c ? 'border-white scale-110' : 'border-white/15'}`} style={{ backgroundColor: c }} />
          ))}
          <button type="button" onClick={() => setMirror((m) => !m)} className={`ml-2 rounded-md px-2.5 py-1 text-[11px] cursor-pointer ${mirror ? 'bg-indigo-500 text-white' : 'bg-white/10 text-zinc-300'}`}>Mirror</button>
        </div>
        <div className="grid w-full grid-cols-8 gap-1 rounded-xl border border-white/10 bg-[#090a0e] p-2">
          {pixels.map((c, i) => (
            <button key={i} type="button" onClick={() => paint(i)} className="aspect-square rounded-sm border border-white/[0.04] cursor-pointer" style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'drum_pad') {
    const labels = ['Kick', 'Snare', 'Hat', 'Synth'];
    const toggle = (r: number, c: number) => {
      const next = steps.map((row) => [...row]);
      next[r][c] = !next[r][c];
      setSteps(next);
      sfx.click();
    };
    return (
      <div className="flex w-full max-w-md flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          {steps.map((row, r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="w-12 text-[11px] text-zinc-400">{labels[r]}</span>
              {row.map((on, c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggle(r, c)}
                  className={`h-9 flex-1 rounded-md border transition cursor-pointer ${
                    on ? 'border-indigo-300/60 bg-indigo-500' : 'border-white/10 bg-white/[0.04]'
                  } ${curStep === c && playingBeat ? 'ring-1 ring-white' : ''}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-3">
          <button type="button" onClick={() => setPlayingBeat((p) => !p)} className="rounded-lg bg-emerald-500 px-6 py-2 text-xs font-medium text-zinc-950 cursor-pointer">
            {playingBeat ? 'Stop Groove' : 'Play Groove'}
          </button>
          <button type="button" onClick={() => setSteps(Array.from({ length: 4 }, () => Array(8).fill(false)))} className="rounded-lg border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-zinc-200 cursor-pointer">
            Clear
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'drag_race') {
    const launch = () => {
      if (raceLight < 3) {
        sfx.error();
        onFinish({ title: 'Jump Start!', subtitle: 'Wait for the green launch signal.', won: false });
        return;
      }
      sfx.win(); setRaceX(100);
      const pts = 100 + Math.floor(Math.random() * 60);
      onScore(pts);
      onFinish({ title: 'Clean Launch', subtitle: 'Turbo reaction off the line.', score: pts, won: true });
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="flex gap-3">
          {[1, 2, 3].map((l) => (
            <span key={l} className={`h-7 w-7 rounded-full ${raceLight >= l ? (l === 3 ? 'bg-emerald-400' : 'bg-rose-500') : 'bg-white/10'}`} />
          ))}
        </div>
        <div className="relative h-12 w-full rounded-xl border border-white/10 bg-[#0d0f15] px-3 flex items-center">
          <div className="h-5 w-12 rounded bg-indigo-400 transition-all duration-300" style={{ transform: `translateX(${raceX * 2.4}%)` }} />
        </div>
        <button type="button" onClick={launch} className="rounded-xl bg-indigo-500 px-8 py-3 text-sm font-medium text-white cursor-pointer">LAUNCH</button>
      </div>
    );
  }

  if (variant === 'tug_2p') {
    const pull = (dir: -1 | 1) => {
      const next = Math.max(0, Math.min(100, rope + dir * 5));
      setRope(next); sfx.pop();
      if (next <= 0) { sfx.win(); onFinish({ title: 'Player 1 Wins', subtitle: 'Pulled past the line!', won: true }); }
      if (next >= 100) { sfx.win(); onFinish({ title: 'Player 2 Wins', subtitle: 'Pulled past the line!', won: true }); }
    };
    return (
      <div className="flex w-full max-w-md flex-col gap-5">
        <div className="relative h-6 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="absolute inset-y-0 left-0 bg-indigo-500/40" style={{ width: `${rope}%` }} />
          <div className="absolute inset-y-0 w-4 -translate-x-1/2 rounded-full bg-white" style={{ left: `${rope}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => pull(-1)} className="h-24 rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-sm font-medium text-indigo-100 cursor-pointer">P1 Pull</button>
          <button type="button" onClick={() => pull(1)} className="h-24 rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-sm font-medium text-emerald-100 cursor-pointer">P2 Pull</button>
        </div>
      </div>
    );
  }

  if (variant === 'tank_2p') {
    const fire = () => {
      const hit = Math.abs(shotAngle - (tankTurn === 1 ? 48 : 52)) <= 12;
      if (hit) {
        sfx.hit();
        if (tankTurn === 1) {
          const hp = t2Hp - 1; setT2Hp(hp);
          if (hp <= 0) return onFinish({ title: 'Tank 1 Wins', subtitle: 'Direct artillery hit.', won: true });
        } else {
          const hp = t1Hp - 1; setT1Hp(hp);
          if (hp <= 0) return onFinish({ title: 'Tank 2 Wins', subtitle: 'Direct artillery hit.', won: true });
        }
      } else sfx.move();
      setTankTurn(tankTurn === 1 ? 2 : 1);
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-4">
        <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
          <span className={tankTurn === 1 ? 'text-indigo-300 font-semibold' : ''}>Tank 1 HP: {t1Hp}</span>
          <span className={tankTurn === 2 ? 'text-emerald-300 font-semibold' : ''}>Tank 2 HP: {t2Hp}</span>
        </div>
        <div className="flex h-28 w-full items-end justify-between rounded-xl border border-white/10 bg-[#0d0f15] px-8 pb-4">
          <div className="h-8 w-12 rounded bg-indigo-400" />
          <div className="h-12 w-16 rounded-t-full bg-zinc-700" />
          <div className="h-8 w-12 rounded bg-emerald-400" />
        </div>
        <div className="flex w-full items-center gap-3 text-xs">
          <span>Angle {shotAngle}°</span>
          <input type="range" min="15" max="80" value={shotAngle} onChange={(e) => setShotAngle(Number(e.target.value))} className="flex-1 accent-indigo-400" />
          <button type="button" onClick={fire} className="rounded-lg bg-indigo-500 px-5 py-2 text-xs font-medium text-white cursor-pointer">Fire</button>
        </div>
      </div>
    );
  }

  if (variant === 'color_mix') {
    const check = () => {
      const diff = Math.abs(targetRgb[0] - myRgb[0]) + Math.abs(targetRgb[1] - myRgb[1]) + Math.abs(targetRgb[2] - myRgb[2]);
      const acc = Math.max(0, Math.round(100 - (diff / 765) * 100));
      onScore(acc); sfx.win();
      onFinish({ title: `${acc}% Match`, subtitle: acc >= 88 ? 'Painter’s eye!' : 'Try balancing the channels closer.', score: acc, scoreLabel: `${acc}%`, won: acc >= 80 });
    };
    return (
      <div className="flex w-full max-w-sm flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="h-24 rounded-xl border border-white/10" style={{ backgroundColor: `rgb(${targetRgb.join(',')})` }} />
          <div className="h-24 rounded-xl border border-white/10" style={{ backgroundColor: `rgb(${myRgb.join(',')})` }} />
        </div>
        {['R', 'G', 'B'].map((ch, idx) => (
          <label key={ch} className="flex items-center gap-3 text-xs text-zinc-300 font-mono-num">
            <span className="w-4">{ch}</span>
            <input type="range" min="0" max="255" value={myRgb[idx]} onChange={(e) => { const n = [...myRgb]; n[idx] = Number(e.target.value); setMyRgb(n); }} className="flex-1" />
            <span className="w-8 text-right">{myRgb[idx]}</span>
          </label>
        ))}
        <button type="button" onClick={check} className="rounded-lg bg-white py-2.5 text-sm font-medium text-zinc-950 cursor-pointer">Compare Swatch</button>
      </div>
    );
  }

  if (variant === 'ear_train') {
    const names = ['C', 'D', 'E', 'G', 'A'];
    const guess = (idx: number) => {
      playTone(PENTA[idx], 0.2, 'sine', 0.06);
      if (idx === earTarget) {
        const ns = score + 1; setScore(ns); onScore(ns); sfx.score();
        setEarTarget(Math.floor(Math.random() * 5));
      } else sfx.error();
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5">
        <div className="font-mono-num text-xs text-zinc-300">Correct: {score}</div>
        <button type="button" onClick={() => playTone(PENTA[earTarget], 0.35, 'triangle', 0.07)} className="rounded-xl bg-indigo-500 px-7 py-3 text-sm font-medium text-white cursor-pointer">
          Play Target Tone
        </button>
        <div className="flex gap-2">
          {names.map((n, i) => (
            <button key={n} type="button" onClick={() => guess(i)} className="h-14 w-12 rounded-lg border border-white/15 bg-white/[0.06] font-mono-num text-sm text-white hover:bg-white/15 cursor-pointer">{n}</button>
          ))}
        </div>
      </div>
    );
  }

  // rhythm | slingshot
  const strike = () => {
    if (Math.abs(beatPos - 50) <= 14) {
      const ns = score + 1; setScore(ns); onScore(ns); sfx.score();
    } else {
      sfx.lose();
      onFinish({ title: 'Off Beat', subtitle: `Combo streak: ${score}`, score, won: false });
    }
  };
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5 py-4">
      <div className="font-mono-num text-sm text-zinc-200">Streak: {score}</div>
      <div className="relative h-12 w-full rounded-xl border border-white/10 bg-[#0d0f15] overflow-hidden">
        <div className="absolute inset-y-0 left-[38%] w-[24%] bg-emerald-500/25 border-x border-emerald-400/60" />
        <div className="absolute inset-y-1 w-3 -translate-x-1/2 rounded-full bg-white" style={{ left: `${beatPos}%` }} />
      </div>
      <button type="button" onClick={strike} className="rounded-xl bg-indigo-500 px-8 py-3 text-sm font-medium text-white cursor-pointer">
        {variant === 'slingshot' ? 'Release Shot' : 'Strike Beat'}
      </button>
    </div>
  );
};
