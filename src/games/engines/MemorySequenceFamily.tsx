import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const SYMBOLS_POOL = ['◆', '●', '▲', '■', '✦', '⬢', '◈', '⬟', '◐', '❖', '⬣', '◎'];
const LETTER_POOL = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K'];
const STROOP_COLORS = [
  { name: 'RED', hex: '#f87171' },
  { name: 'BLUE', hex: '#60a5fa' },
  { name: 'GREEN', hex: '#34d399' },
  { name: 'AMBER', hex: '#fbbf24' },
];

export const MemorySequenceFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // memory_4x4 | memory_4x5 | memory_letters | simon | simon_fast | number_span | chimp | stroop | odd_one | hue

  // Memory flip state
  const [cards, setCards] = useState<string[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  // Simon state
  const [seq, setSeq] = useState<number[]>([]);
  const [inputIdx, setInputIdx] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [simonAccept, setSimonAccept] = useState(false);

  // Number span state
  const [level, setLevel] = useState(1);
  const [spanNum, setSpanNum] = useState('');
  const [spanShow, setSpanShow] = useState(true);
  const [spanInput, setSpanInput] = useState('');

  // Chimp test state
  const [chimpNodes, setChimpNodes] = useState<{ n: number; pos: number }[]>([]);
  const [chimpNext, setChimpNext] = useState(1);
  const [chimpHidden, setChimpHidden] = useState(false);

  // Stroop state
  const [stroopWord, setStroopWord] = useState(0);
  const [stroopInk, setStroopInk] = useState(1);
  const [stroopScore, setStroopScore] = useState(0);
  const [stroopTime, setStroopTime] = useState(25);

  // Odd one out / Hue
  const [oddIdx, setOddIdx] = useState(0);
  const [baseHue, setBaseHue] = useState(220);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const playSimonRound = (currentSeq: number[], fast: boolean) => {
    const next = [...currentSeq, Math.floor(Math.random() * 4)];
    setSeq(next);
    setInputIdx(0);
    setSimonAccept(false);
    onStatus(`Watch sequence · Level ${next.length}`);
    const step = fast ? 380 : 600;
    const flash = fast ? 210 : 320;
    next.forEach((pad, i) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setActivePad(pad);
          sfx.simon(pad);
          timersRef.current.push(window.setTimeout(() => setActivePad(null), flash));
        }, 420 + i * step)
      );
    });
    timersRef.current.push(
      window.setTimeout(() => {
        setSimonAccept(true);
        onStatus('Your turn');
      }, 420 + next.length * step)
    );
  };

  const setupChimp = (lvl: number) => {
    const count = Math.min(9, lvl + 3);
    const slots = Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, count);
    setChimpNodes(slots.map((pos, idx) => ({ n: idx + 1, pos })));
    setChimpNext(1);
    setChimpHidden(false);
    onStatus(`Level ${lvl} · Tap numbers 1 to ${count} in order`);
  };

  const setupSpan = (lvl: number) => {
    const len = lvl + 2;
    const n = Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');
    setSpanNum(n);
    setSpanShow(true);
    setSpanInput('');
    onStatus(`Memorize the ${len}-digit number`);
    timersRef.current.push(window.setTimeout(() => setSpanShow(false), 1200 + len * 260));
  };

  useEffect(() => {
    clearTimers();
    setMoves(0);
    setLevel(1);
    setFlipped([]);
    setMatched([]);
    setStroopScore(0);
    setStroopTime(25);

    if (variant.startsWith('memory_')) {
      const pairs = variant === 'memory_4x5' ? 10 : 8;
      const pool = variant === 'memory_letters' ? LETTER_POOL : SYMBOLS_POOL;
      const chosen = pool.slice(0, pairs);
      setCards([...chosen, ...chosen].sort(() => Math.random() - 0.5));
      onStatus(`Find all ${pairs} matching pairs`);
    } else if (variant === 'simon' || variant === 'simon_fast') {
      playSimonRound([], variant === 'simon_fast');
    } else if (variant === 'number_span') {
      setupSpan(1);
    } else if (variant === 'chimp') {
      setupChimp(1);
    } else if (variant === 'stroop') {
      setStroopWord(Math.floor(Math.random() * 4));
      setStroopInk(Math.floor(Math.random() * 4));
      onStatus('Tap the color of the INK, not the word');
    } else if (variant === 'odd_one' || variant === 'hue') {
      setOddIdx(Math.floor(Math.random() * 16));
      setBaseHue(Math.floor(Math.random() * 360));
      onStatus(variant === 'hue' ? 'Spot the slightly different shade' : 'Tap the unique glyph');
    }
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restartSignal, variant]);

  useEffect(() => {
    if (variant !== 'stroop') return;
    const t = window.setInterval(() => {
      setStroopTime((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          sfx.win();
          onFinish({ title: 'Time Up', subtitle: `Correct matches: ${stroopScore}`, score: stroopScore, won: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onFinish, stroopScore, variant]);

  if (variant.startsWith('memory_')) {
    const flip = (idx: number) => {
      if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
      sfx.flip();
      const nf = [...flipped, idx];
      setFlipped(nf);
      if (nf.length === 2) {
        const nm = moves + 1;
        setMoves(nm);
        if (cards[nf[0]] === cards[nf[1]]) {
          const nextMatched = [...matched, ...nf];
          setMatched(nextMatched);
          setFlipped([]);
          sfx.score();
          if (nextMatched.length === cards.length) {
            onScore(nm);
            sfx.win();
            onFinish({ title: 'All Pairs Found', subtitle: `Cleared in ${nm} moves.`, score: nm, scoreLabel: `${nm} moves`, won: true });
          }
        } else {
          timersRef.current.push(window.setTimeout(() => setFlipped([]), 650));
        }
      }
    };
    const cols = variant === 'memory_4x5' ? 5 : 4;
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-4">
        <div className="font-mono-num text-xs text-zinc-300">
          Moves: {moves} · Pairs: {matched.length / 2} / {cards.length / 2}
        </div>
        <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {cards.map((sym, idx) => {
            const shown = flipped.includes(idx) || matched.includes(idx);
            const isMatch = matched.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => flip(idx)}
                className={`flex aspect-square items-center justify-center rounded-xl border text-2xl transition-all duration-150 cursor-pointer ${
                  isMatch
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : shown
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-white animate-tile-flip'
                    : 'border-white/10 bg-white/[0.04] text-zinc-600 hover:bg-white/[0.08]'
                }`}
              >
                {shown ? sym : '·'}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'simon' || variant === 'simon_fast') {
    const pads = [
      { bg: 'bg-emerald-500', dim: 'bg-emerald-500/35' },
      { bg: 'bg-rose-500', dim: 'bg-rose-500/35' },
      { bg: 'bg-amber-400', dim: 'bg-amber-400/35' },
      { bg: 'bg-indigo-500', dim: 'bg-indigo-500/35' },
    ];
    const press = (i: number) => {
      if (!simonAccept) return;
      setActivePad(i);
      sfx.simon(i);
      timersRef.current.push(window.setTimeout(() => setActivePad(null), 160));
      if (i !== seq[inputIdx]) {
        setSimonAccept(false);
        sfx.lose();
        onFinish({ title: 'Sequence Broken', subtitle: `Reached level ${seq.length}.`, score: seq.length - 1, won: false });
        return;
      }
      if (inputIdx + 1 === seq.length) {
        onScore(seq.length);
        setSimonAccept(false);
        timersRef.current.push(window.setTimeout(() => playSimonRound(seq, variant === 'simon_fast'), 500));
      } else {
        setInputIdx(inputIdx + 1);
      }
    };
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono-num text-sm text-zinc-200">Level: {seq.length || 1}</div>
        <div className="grid grid-cols-2 gap-3">
          {pads.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => press(i)}
              className={`h-28 w-28 rounded-2xl border border-white/15 transition-all duration-100 cursor-pointer ${
                activePad === i ? `${p.bg} scale-105` : p.dim
              }`}
              aria-label={`Pad ${i + 1}`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'number_span') {
    const submit = (e: React.FormEvent) => {
      e.preventDefault();
      if (spanInput.trim() === spanNum) {
        sfx.score();
        const nl = level + 1;
        setLevel(nl);
        onScore(level);
        setupSpan(nl);
      } else {
        sfx.lose();
        onFinish({ title: 'Incorrect Recall', subtitle: `It was ${spanNum}. Reached level ${level}.`, score: level - 1, won: false });
      }
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-4">
        <div className="font-mono-num text-xs text-zinc-400">Level {level}</div>
        {spanShow ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-8 py-6 font-mono-num text-4xl tracking-[0.2em] text-white animate-pop">
            {spanNum}
          </div>
        ) : (
          <form onSubmit={submit} className="flex w-full gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={spanInput}
              onChange={(e) => setSpanInput(e.target.value)}
              placeholder="Enter digits..."
              className="flex-1 rounded-lg border border-white/15 bg-white/[0.05] px-4 py-3 font-mono-num text-lg text-white outline-none focus:border-indigo-400"
            />
            <button type="submit" className="rounded-lg bg-indigo-500 px-5 text-sm font-medium text-white hover:bg-indigo-400 cursor-pointer">
              Check
            </button>
          </form>
        )}
      </div>
    );
  }

  if (variant === 'chimp') {
    const press = (n: number) => {
      if (n !== chimpNext) {
        sfx.lose();
        onFinish({ title: 'Wrong Order', subtitle: `Cleared ${level - 1} rounds.`, score: level - 1, won: false });
        return;
      }
      sfx.pop();
      if (n === 1) setChimpHidden(true);
      if (n === chimpNodes.length) {
        sfx.score();
        onScore(level);
        const nl = level + 1;
        setLevel(nl);
        setupChimp(nl);
      } else {
        setChimpNext(n + 1);
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="font-mono-num text-xs text-zinc-300">Level {level}</div>
        <div className="grid w-full grid-cols-4 gap-2">
          {Array.from({ length: 16 }).map((_, pos) => {
            const node = chimpNodes.find((x) => x.pos === pos && x.n >= chimpNext);
            if (!node) return <div key={pos} className="aspect-square" />;
            return (
              <button
                key={pos}
                type="button"
                onClick={() => press(node.n)}
                className="flex aspect-square items-center justify-center rounded-lg border border-white/20 bg-white text-lg font-semibold text-zinc-950 transition hover:scale-105 cursor-pointer"
              >
                {chimpHidden ? '' : node.n}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'stroop') {
    const pick = (idx: number) => {
      if (idx === stroopInk) {
        const ns = stroopScore + 1;
        setStroopScore(ns);
        onScore(ns);
        sfx.score();
      } else {
        sfx.error();
      }
      setStroopWord(Math.floor(Math.random() * 4));
      setStroopInk(Math.floor(Math.random() * 4));
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-6 py-2">
        <div className="flex w-full justify-between font-mono-num text-xs text-zinc-300">
          <span>Score: {stroopScore}</span>
          <span>{stroopTime}s</span>
        </div>
        <div className="font-display text-5xl font-bold tracking-wide" style={{ color: STROOP_COLORS[stroopInk].hex }}>
          {STROOP_COLORS[stroopWord].name}
        </div>
        <div className="grid w-full grid-cols-2 gap-2.5">
          {STROOP_COLORS.map((c, idx) => (
            <button
              key={c.name}
              type="button"
              onClick={() => pick(idx)}
              className="rounded-xl border border-white/10 bg-white/[0.04] py-3.5 text-sm font-medium text-zinc-100 hover:bg-white/[0.1] cursor-pointer"
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // odd_one | hue
  const diffDelta = Math.max(4, 24 - level * 2);
  const pickTile = (idx: number) => {
    if (idx === oddIdx) {
      sfx.score();
      const nl = level + 1;
      setLevel(nl);
      onScore(level);
      setOddIdx(Math.floor(Math.random() * 16));
      setBaseHue(Math.floor(Math.random() * 360));
    } else {
      sfx.lose();
      onFinish({ title: 'Missed It', subtitle: `Reached stage ${level}.`, score: level - 1, won: false });
    }
  };
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <div className="font-mono-num text-xs text-zinc-300">Stage {level}</div>
      <div className="grid w-full grid-cols-4 gap-2">
        {Array.from({ length: 16 }).map((_, idx) => {
          const isOdd = idx === oddIdx;
          if (variant === 'hue') {
            return (
              <button
                key={idx}
                type="button"
                onClick={() => pickTile(idx)}
                className="aspect-square rounded-lg transition hover:scale-105 cursor-pointer"
                style={{ backgroundColor: `hsl(${baseHue}, 58%, ${isOdd ? 52 + diffDelta * 0.55 : 52}%)` }}
                aria-label={`Swatch ${idx + 1}`}
              />
            );
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => pickTile(idx)}
              className="flex aspect-square items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-2xl text-zinc-200 hover:bg-white/[0.09] cursor-pointer"
            >
              {isOdd ? '◈' : '◇'}
            </button>
          );
        })}
      </div>
    </div>
  );
};
