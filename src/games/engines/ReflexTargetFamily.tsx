import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

export const ReflexTargetFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // reaction | aim | moving_target | flick | rings | stack | timing | orbit | whack | duel_2p

  // Shared display state
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'ready' | 'active' | 'done'>('idle');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [message, setMessage] = useState('Tap to start');
  const [target, setTarget] = useState({ x: 50, y: 50, size: 52 });
  const [whackIdx, setWhackIdx] = useState<number>(-1);
  const [duelP1, setDuelP1] = useState(0);
  const [duelP2, setDuelP2] = useState(0);
  const [meterPos, setMeterPos] = useState(0);
  const [targetZone, setTargetZone] = useState({ start: 42, width: 16 });
  const [stackLevels, setStackLevels] = useState<{ left: number; width: number }[]>([{ left: 25, width: 50 }]);
  const [movingBar, setMovingBar] = useState({ left: 0, width: 50 });
  const [ringScale, setRingScale] = useState(1.8);
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [orbitTarget, setOrbitTarget] = useState(Math.PI);

  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const startedRef = useRef<number>(0);
  const scoreRef = useRef(0);
  const activeRef = useRef(false);
  const dirRef = useRef(1);
  const meterRef = useRef(0);
  const barPosRef = useRef(0);
  const barDirRef = useRef(1);
  const ringRef = useRef(1.8);
  const angleRef = useRef(0);
  const targetAngleRef = useRef(Math.PI);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    cancelAnimationFrame(rafRef.current);
  };

  useEffect(() => {
    clearTimers();
    scoreRef.current = 0;
    activeRef.current = false;
    setScore(0);
    setTimeLeft(20);
    setDuelP1(0);
    setDuelP2(0);
    setWhackIdx(-1);
    setStackLevels([{ left: 25, width: 50 }]);
    setMovingBar({ left: 0, width: 50 });
    setTargetZone({ start: 42, width: 16 });
    setRingScale(1.8);
    ringRef.current = 1.8;
    barPosRef.current = 0;
    barDirRef.current = 1;
    meterRef.current = 0;
    dirRef.current = 1;
    angleRef.current = 0;
    targetAngleRef.current = Math.PI;
    setOrbitTarget(Math.PI);

    if (variant === 'reaction') {
      setPhase('idle');
      setMessage('Tap to start');
      onStatus('Wait for green, then tap fast');
    } else if (variant === 'duel_2p') {
      setPhase('active');
      onStatus('P1: A key (left) · P2: L key (right) · First to 30');
    } else if (variant === 'timing') {
      setPhase('active');
      onStatus('Tap or press Space when the cursor hits the zone');
      const loop = () => {
        meterRef.current += dirRef.current * (1.5 + Math.min(2.4, scoreRef.current * 0.16));
        if (meterRef.current >= 100) { meterRef.current = 100; dirRef.current = -1; }
        if (meterRef.current <= 0) { meterRef.current = 0; dirRef.current = 1; }
        setMeterPos(meterRef.current);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } else if (variant === 'stack') {
      setPhase('active');
      onStatus('Tap or press Space to drop each layer');
      const loop = () => {
        barPosRef.current += barDirRef.current * (1.0 + Math.min(2.2, scoreRef.current * 0.08));
        if (barPosRef.current >= 50) { barPosRef.current = 50; barDirRef.current = -1; }
        if (barPosRef.current <= 0) { barPosRef.current = 0; barDirRef.current = 1; }
        setMovingBar((prev) => ({ left: barPosRef.current, width: prev.width }));
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } else if (variant === 'rings') {
      setPhase('active');
      onStatus('Tap or Space when the outer ring meets the inner ring');
      const loop = () => {
        ringRef.current -= 0.015 + Math.min(0.025, scoreRef.current * 0.0015);
        if (ringRef.current < 0.35) {
          cancelAnimationFrame(rafRef.current);
          sfx.lose();
          setPhase('done');
          onFinish({ title: 'Ring Missed', subtitle: 'Too late.', score: scoreRef.current, won: false });
          return;
        }
        setRingScale(ringRef.current);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } else if (variant === 'orbit') {
      setPhase('active');
      onStatus('Tap or Space when the dot crosses the marker');
      const loop = () => {
        angleRef.current = (angleRef.current + 0.04 + Math.min(0.045, scoreRef.current * 0.0025)) % (Math.PI * 2);
        setOrbitAngle(angleRef.current);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } else if (variant === 'whack') {
      setPhase('active');
      activeRef.current = true;
      onStatus('Tap each lit node before it moves');
      const hop = () => {
        if (!activeRef.current) return;
        setWhackIdx(Math.floor(Math.random() * 9));
        timerRef.current = window.setTimeout(hop, Math.max(420, 920 - scoreRef.current * 18));
      };
      hop();
    } else {
      // aim | moving_target | flick
      setPhase('active');
      activeRef.current = true;
      setTimeLeft(variant === 'flick' ? 15 : 20);
      setTarget({
        x: 15 + Math.random() * 70,
        y: 18 + Math.random() * 64,
        size: variant === 'flick' ? 40 : 54,
      });
      onStatus('Hit as many targets as possible');
    }

    return clearTimers;
  }, [onFinish, onStatus, restartSignal, variant]);

  // Countdown for aim / moving_target / flick / whack
  useEffect(() => {
    if (phase !== 'active') return;
    if (!['aim', 'moving_target', 'flick', 'whack'].includes(variant)) return;

    const countdown = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(countdown);
          activeRef.current = false;
          setPhase('done');
          sfx.win();
          onFinish({
            title: 'Time Up',
            subtitle: `Targets hit: ${scoreRef.current}`,
            score: scoreRef.current,
            won: true,
          });
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    let moveInt: number | null = null;
    if (variant === 'moving_target') {
      moveInt = window.setInterval(() => {
        setTarget((prev) => ({
          ...prev,
          x: Math.max(12, Math.min(88, prev.x + (Math.random() - 0.5) * 18)),
          y: Math.max(14, Math.min(84, prev.y + (Math.random() - 0.5) * 18)),
        }));
      }, 420);
    }

    return () => {
      clearInterval(countdown);
      if (moveInt) clearInterval(moveInt);
    };
  }, [onFinish, phase, variant]);

  const handleAction = () => {
    if (phase === 'done') return;

    if (variant === 'timing') {
      const inZone = meterRef.current >= targetZone.start && meterRef.current <= targetZone.start + targetZone.width;
      if (inZone) {
        const next = scoreRef.current + 1;
        scoreRef.current = next;
        setScore(next);
        onScore(next);
        sfx.score();
        const nw = Math.max(7, 16 - next * 0.6);
        setTargetZone({ start: 12 + Math.random() * (76 - nw), width: nw });
      } else {
        cancelAnimationFrame(rafRef.current);
        sfx.lose();
        setPhase('done');
        onFinish({ title: 'Missed Zone', subtitle: `Streak: ${scoreRef.current}`, score: scoreRef.current, won: false });
      }
    } else if (variant === 'stack') {
      const prev = stackLevels[stackLevels.length - 1];
      const curLeft = barPosRef.current;
      const curWidth = movingBar.width;
      const overlapStart = Math.max(prev.left, curLeft);
      const overlapEnd = Math.min(prev.left + prev.width, curLeft + curWidth);
      const overlap = overlapEnd - overlapStart;

      if (overlap <= 1.2) {
        cancelAnimationFrame(rafRef.current);
        sfx.lose();
        setPhase('done');
        onFinish({ title: 'Tower Collapsed', subtitle: `Height: ${scoreRef.current} layers`, score: scoreRef.current, won: false });
        return;
      }

      const next = scoreRef.current + 1;
      scoreRef.current = next;
      setScore(next);
      onScore(next);
      sfx.pop();
      setStackLevels((levels) => [...levels.slice(-11), { left: overlapStart, width: overlap }]);
      setMovingBar({ left: 0, width: overlap });
      barPosRef.current = 0;
    } else if (variant === 'rings') {
      const diff = Math.abs(ringRef.current - 1.0);
      if (diff <= 0.24) {
        const next = scoreRef.current + 1;
        scoreRef.current = next;
        setScore(next);
        onScore(next);
        sfx.score();
        ringRef.current = 1.9;
        setRingScale(1.9);
      } else {
        cancelAnimationFrame(rafRef.current);
        sfx.lose();
        setPhase('done');
        onFinish({ title: 'Off Beat', subtitle: `Rings synced: ${scoreRef.current}`, score: scoreRef.current, won: false });
      }
    } else if (variant === 'orbit') {
      const diff = Math.abs(Math.atan2(Math.sin(angleRef.current - targetAngleRef.current), Math.cos(angleRef.current - targetAngleRef.current)));
      if (diff <= 0.34) {
        const next = scoreRef.current + 1;
        scoreRef.current = next;
        setScore(next);
        onScore(next);
        sfx.score();
        const nt = Math.random() * Math.PI * 2;
        targetAngleRef.current = nt;
        setOrbitTarget(nt);
      } else {
        cancelAnimationFrame(rafRef.current);
        sfx.lose();
        setPhase('done');
        onFinish({ title: 'Missed Marker', subtitle: `Hits: ${scoreRef.current}`, score: scoreRef.current, won: false });
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (variant === 'duel_2p' && phase === 'active') {
        if (e.key.toLowerCase() === 'a') {
          setDuelP1((p) => {
            const next = p + 1;
            sfx.pop();
            if (next >= 30) {
              setPhase('done');
              sfx.win();
              onFinish({ title: 'Player 1 Wins', subtitle: `Beat Player 2 by ${next - duelP2} taps.`, won: true });
            }
            return next;
          });
        } else if (e.key.toLowerCase() === 'l') {
          setDuelP2((p) => {
            const next = p + 1;
            sfx.pop();
            if (next >= 30) {
              setPhase('done');
              sfx.win();
              onFinish({ title: 'Player 2 Wins', subtitle: `Beat Player 1 by ${next - duelP1} taps.`, won: true });
            }
            return next;
          });
        }
        return;
      }
      if (e.key === ' ' && ['timing', 'stack', 'rings', 'orbit'].includes(variant)) {
        e.preventDefault();
        handleAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (variant === 'reaction') {
    const handleTap = () => {
      if (phase === 'idle' || phase === 'done') {
        setPhase('waiting');
        setMessage('Wait for green...');
        sfx.click();
        timerRef.current = window.setTimeout(() => {
          setPhase('ready');
          setMessage('TAP NOW');
          startedRef.current = performance.now();
          sfx.pop();
        }, 1100 + Math.random() * 2600);
      } else if (phase === 'waiting') {
        clearTimers();
        setPhase('idle');
        setMessage('Too early · Tap to retry');
        sfx.error();
      } else if (phase === 'ready') {
        const ms = Math.round(performance.now() - startedRef.current);
        setPhase('done');
        setScore(ms);
        onScore(ms);
        sfx.score();
        setMessage(`${ms} ms · Tap to go again`);
        onFinish({
          title: `${ms} ms`,
          subtitle: ms < 220 ? 'Sharp reflexes.' : ms < 310 ? 'Solid timing.' : 'Try again to shave off milliseconds.',
          score: ms,
          scoreLabel: `${ms} ms`,
          won: true,
        });
      }
    };

    return (
      <div className="flex w-full flex-col items-center gap-4">
        <button
          type="button"
          onClick={handleTap}
          className={`flex h-56 w-full max-w-md flex-col items-center justify-center rounded-2xl border text-lg font-medium tracking-tight transition-all duration-150 active:scale-[0.99] cursor-pointer ${
            phase === 'waiting'
              ? 'border-rose-400/40 bg-rose-500/20 text-rose-100'
              : phase === 'ready'
              ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
              : 'border-white/10 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.07]'
          }`}
        >
          <span>{message}</span>
        </button>
      </div>
    );
  }

  if (variant === 'duel_2p') {
    const tap = (player: 1 | 2) => {
      if (phase !== 'active') return;
      sfx.pop();
      if (player === 1) {
        setDuelP1((p) => {
          const next = p + 1;
          if (next >= 30) {
            setPhase('done');
            sfx.win();
            onFinish({ title: 'Player 1 Wins', subtitle: `30 to ${duelP2}`, won: true });
          }
          return next;
        });
      } else {
        setDuelP2((p) => {
          const next = p + 1;
          if (next >= 30) {
            setPhase('done');
            sfx.win();
            onFinish({ title: 'Player 2 Wins', subtitle: `30 to ${duelP1}`, won: true });
          }
          return next;
        });
      }
    };
    return (
      <div className="grid w-full max-w-lg grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => tap(1)}
          className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-100 transition-transform active:scale-95 cursor-pointer"
        >
          <span className="text-xs uppercase tracking-wider text-indigo-300">Player 1 (A)</span>
          <span className="font-mono-num text-4xl font-semibold">{duelP1}</span>
          <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-indigo-400 transition-all duration-100" style={{ width: `${(duelP1 / 30) * 100}%` }} />
          </div>
        </button>
        <button
          type="button"
          onClick={() => tap(2)}
          className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-100 transition-transform active:scale-95 cursor-pointer"
        >
          <span className="text-xs uppercase tracking-wider text-emerald-300">Player 2 (L)</span>
          <span className="font-mono-num text-4xl font-semibold">{duelP2}</span>
          <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${(duelP2 / 30) * 100}%` }} />
          </div>
        </button>
      </div>
    );
  }

  if (variant === 'whack') {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="flex w-full justify-between font-mono-num text-sm text-zinc-300">
          <span>Hits: {score}</span>
          <span>{timeLeft}s</span>
        </div>
        <div className="grid w-full grid-cols-3 gap-2.5">
          {Array.from({ length: 9 }).map((_, idx) => {
            const lit = whackIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (!lit || phase !== 'active') return;
                  const next = scoreRef.current + 1;
                  scoreRef.current = next;
                  setScore(next);
                  onScore(next);
                  sfx.pop();
                  setWhackIdx(-1);
                }}
                className={`aspect-square rounded-xl border transition-all duration-150 cursor-pointer ${
                  lit
                    ? 'scale-105 border-indigo-300/60 bg-indigo-500/80 shadow-lg shadow-indigo-500/25'
                    : 'border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
                aria-label={`Node ${idx + 1}`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'timing') {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-6 py-4">
        <div className="font-mono-num text-sm text-zinc-200">Streak: {score}</div>
        <div className="relative h-12 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0f15]">
          <div
            className="absolute inset-y-0 bg-emerald-500/35 border-x border-emerald-400/60"
            style={{ left: `${targetZone.start}%`, width: `${targetZone.width}%` }}
          />
          <div
            className="absolute inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-white shadow"
            style={{ left: `${meterPos}%` }}
          />
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="rounded-xl bg-indigo-500 px-8 py-3 text-sm font-medium text-white transition hover:bg-indigo-400 active:scale-95 cursor-pointer"
        >
          Lock Position
        </button>
      </div>
    );
  }

  if (variant === 'stack') {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Height: {score}</div>
        <div
          onClick={handleAction}
          className="relative h-72 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0f15] cursor-pointer"
        >
          {/* Active moving layer */}
          <div
            className="absolute h-5 rounded-sm bg-white"
            style={{
              left: `${movingBar.left}%`,
              width: `${movingBar.width}%`,
              bottom: `${Math.min(240, stackLevels.length * 20)}px`,
            }}
          />
          {stackLevels.map((lvl, idx) => (
            <div
              key={idx}
              className="absolute h-5 rounded-sm transition-all duration-150"
              style={{
                left: `${lvl.left}%`,
                width: `${lvl.width}%`,
                bottom: `${idx * 20}px`,
                backgroundColor: game.accent,
                opacity: 0.45 + (idx / stackLevels.length) * 0.55,
              }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="rounded-lg border border-white/10 bg-white/[0.06] px-6 py-2 text-xs font-medium text-zinc-100 hover:bg-white/10 cursor-pointer"
        >
          Drop Layer (Space)
        </button>
      </div>
    );
  }

  if (variant === 'rings') {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Synced: {score}</div>
        <button
          type="button"
          onClick={handleAction}
          className="relative flex h-64 w-64 items-center justify-center rounded-2xl border border-white/10 bg-[#0d0f15] cursor-pointer"
        >
          <div className="h-24 w-24 rounded-full border-2 border-white/25" />
          <div
            className="absolute h-24 w-24 rounded-full border-2"
            style={{ borderColor: game.accent, transform: `scale(${ringScale})` }}
          />
        </button>
      </div>
    );
  }

  if (variant === 'orbit') {
    const r = 88;
    const x = 128 + Math.cos(orbitAngle) * r;
    const y = 128 + Math.sin(orbitAngle) * r;
    const tx = 128 + Math.cos(orbitTarget) * r;
    const ty = 128 + Math.sin(orbitTarget) * r;
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Hits: {score}</div>
        <button
          type="button"
          onClick={handleAction}
          className="rounded-2xl border border-white/10 bg-[#0d0f15] p-2 cursor-pointer"
        >
          <svg width="256" height="256" viewBox="0 0 256 256">
            <circle cx="128" cy="128" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            <circle cx={tx} cy={ty} r="13" fill="none" stroke="#34d399" strokeWidth="3" />
            <circle cx={x} cy={y} r="9" fill={game.accent} />
          </svg>
        </button>
      </div>
    );
  }

  // aim | moving_target | flick
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-3">
      <div className="flex w-full justify-between font-mono-num text-sm text-zinc-300">
        <span>Hits: {score}</span>
        <span>{timeLeft}s</span>
      </div>
      <div className="relative h-72 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0f15]">
        {phase === 'active' && (
          <button
            type="button"
            onClick={() => {
              const next = scoreRef.current + 1;
              scoreRef.current = next;
              setScore(next);
              onScore(next);
              sfx.pop();
              setTarget({
                x: 10 + Math.random() * 80,
                y: 12 + Math.random() * 76,
                size: variant === 'flick' ? Math.max(28, 42 - next * 0.4) : 52,
              });
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 transition-transform duration-75 active:scale-90 cursor-crosshair"
            style={{
              left: `${target.x}%`,
              top: `${target.y}%`,
              width: `${target.size}px`,
              height: `${target.size}px`,
              backgroundColor: game.accent,
            }}
            aria-label="Target"
          />
        )}
      </div>
    </div>
  );
};
