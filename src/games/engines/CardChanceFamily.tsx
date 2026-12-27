import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

interface Card { rank: string; suit: string; value: number; red: boolean; }

function drawCard(): Card {
  const rIdx = Math.floor(Math.random() * 13);
  const sIdx = Math.floor(Math.random() * 4);
  const suit = SUITS[sIdx];
  const value = rIdx === 0 ? 11 : rIdx >= 10 ? 10 : rIdx + 1;
  return { rank: RANKS[rIdx], suit, value, red: suit === '♥' || suit === '♦' };
}

function handValue(hand: Card[]): number {
  let total = hand.reduce((a, c) => a + c.value, 0);
  let aces = hand.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

const POKER_HANDS = [
  { label: 'Flush', cards: ['2♥', '6♥', '9♥', 'J♥', 'K♥'] },
  { label: 'Straight', cards: ['5♠', '6♦', '7♣', '8♥', '9♠'] },
  { label: 'Full House', cards: ['Q♠', 'Q♥', 'Q♦', '4♣', '4♠'] },
  { label: 'Four of a Kind', cards: ['7♠', '7♥', '7♦', '7♣', 'A♠'] },
];

export const CardChanceFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // rps | rpsls | blackjack | highlow_card | war | coin | pig_2p | yahtzee | slots | roulette | poker_quiz | tripeaks

  const [you, setYou] = useState(0);
  const [ai, setAi] = useState(0);
  const [msg, setMsg] = useState('');

  // Blackjack
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [bjDone, setBjDone] = useState(false);

  // High-Low / War
  const [cardA, setCardA] = useState<Card>(() => drawCard());
  const [cardB, setCardB] = useState<Card>(() => drawCard());

  // Coin / Roulette
  const [streak, setStreak] = useState(0);

  // Pig 2P
  const [pigScores, setPigScores] = useState([0, 0]);
  const [pigTurn, setPigTurn] = useState(0);
  const [pigPot, setPigPot] = useState(0);
  const [dieFace, setDieFace] = useState(1);

  // Yahtzee-lite
  const [dice, setDice] = useState<number[]>([1, 2, 3, 4, 5]);
  const [rollsLeft, setRollsLeft] = useState(3);

  // Slots
  const SLOT_SYMS = ['◆', '▲', '●', '✦', '7'];
  const [reels, setReels] = useState([0, 1, 2]);

  // Poker quiz
  const [pokerIdx, setPokerIdx] = useState(0);

  // Tripeaks lite (pairs summing to 13)
  const [triCards, setTriCards] = useState<number[]>([]);
  const [triPicked, setTriPicked] = useState<number | null>(null);

  useEffect(() => {
    setYou(0);
    setAi(0);
    setStreak(0);
    setMsg('');
    setBjDone(false);
    setPigScores([0, 0]);
    setPigTurn(0);
    setPigPot(0);
    setRollsLeft(3);
    setTriPicked(null);

    if (variant === 'blackjack') {
      setPlayerHand([drawCard(), drawCard()]);
      setDealerHand([drawCard(), drawCard()]);
      onStatus('Get closer to 21 than the dealer');
    } else if (variant === 'highlow_card') {
      setCardA(drawCard());
      onStatus('Predict if the next card is higher or lower');
    } else if (variant === 'war') {
      setCardA(drawCard());
      setCardB(drawCard());
      onStatus('Draw higher rank than the opponent');
    } else if (variant === 'pig_2p') {
      onStatus('Roll to build pot · Hold to bank · First to 50 wins');
    } else if (variant === 'yahtzee') {
      setDice([1, 2, 3, 4, 5]);
      onStatus('Roll up to 3 times to maximize matching dice');
    } else if (variant === 'tripeaks') {
      setTriCards([3, 10, 4, 9, 5, 8, 6, 7, 2, 11, 1, 12].sort(() => Math.random() - 0.5));
      onStatus('Clear pairs of cards that sum to 13');
    } else if (variant === 'poker_quiz') {
      setPokerIdx(Math.floor(Math.random() * POKER_HANDS.length));
      onStatus('Identify the poker hand');
    } else if (variant === 'rpsls') {
      onStatus('Rock, Paper, Scissors, Lizard, Spock');
    } else {
      onStatus('Make your move');
    }
  }, [onStatus, restartSignal, variant]);

  const CardView = ({ card }: { card: Card }) => (
    <div className="flex h-24 w-16 flex-col items-center justify-center rounded-xl border border-white/15 bg-zinc-100 font-mono-num shadow-sm">
      <span className={`text-lg font-bold ${card.red ? 'text-rose-600' : 'text-zinc-900'}`}>{card.rank}</span>
      <span className={`text-lg ${card.red ? 'text-rose-600' : 'text-zinc-900'}`}>{card.suit}</span>
    </div>
  );

  if (variant === 'rps' || variant === 'rpsls') {
    const items = variant === 'rpsls'
      ? ['Rock', 'Paper', 'Scissors', 'Lizard', 'Spock']
      : ['Rock', 'Paper', 'Scissors'];
    const beats: Record<string, string[]> = {
      Rock: ['Scissors', 'Lizard'],
      Paper: ['Rock', 'Spock'],
      Scissors: ['Paper', 'Lizard'],
      Lizard: ['Spock', 'Paper'],
      Spock: ['Scissors', 'Rock'],
    };
    const play = (choice: string) => {
      const opp = items[Math.floor(Math.random() * items.length)];
      if (choice === opp) {
        setMsg(`Both picked ${choice} — Tie`);
        sfx.click();
      } else if (beats[choice].includes(opp)) {
        const ny = you + 1;
        setYou(ny);
        onScore(ny);
        setMsg(`${choice} beats ${opp} — You win`);
        sfx.score();
      } else {
        setAi((a) => a + 1);
        setMsg(`${opp} beats ${choice} — AI wins`);
        sfx.error();
      }
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5 py-3">
        <div className="font-mono-num text-sm text-zinc-200">You {you} — {ai} AI</div>
        <div className="min-h-6 text-xs text-zinc-400">{msg || 'Pick your move'}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => play(item)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-zinc-100 hover:border-indigo-400/50 hover:bg-indigo-500/15 cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'blackjack') {
    const pVal = handValue(playerHand);
    const dVal = handValue(dealerHand);
    const hit = () => {
      if (bjDone) return;
      const next = [...playerHand, drawCard()];
      setPlayerHand(next);
      sfx.flip();
      if (handValue(next) > 21) {
        setBjDone(true);
        sfx.lose();
        onFinish({ title: 'Bust', subtitle: `Total ${handValue(next)}.`, won: false });
      }
    };
    const stand = () => {
      if (bjDone) return;
      let dh = [...dealerHand];
      while (handValue(dh) < 17) dh.push(drawCard());
      setDealerHand(dh);
      setBjDone(true);
      const dv = handValue(dh);
      const won = dv > 21 || pVal > dv;
      if (won) { onScore(pVal); sfx.win(); } else sfx.lose();
      onFinish({
        title: dv === pVal ? 'Push' : won ? 'You Win' : 'Dealer Wins',
        subtitle: `You ${pVal} vs Dealer ${dv}`,
        score: won ? pVal : undefined,
        won,
      });
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="text-center">
          <div className="mb-2 text-xs text-zinc-400">Dealer {bjDone ? `(${dVal})` : ''}</div>
          <div className="flex justify-center gap-2">
            {dealerHand.map((c, i) =>
              i === 1 && !bjDone ? (
                <div key={i} className="flex h-24 w-16 items-center justify-center rounded-xl border border-white/15 bg-indigo-950 text-zinc-500">?</div>
              ) : (
                <CardView key={i} card={c} />
              )
            )}
          </div>
        </div>
        <div className="text-center">
          <div className="mb-2 text-xs text-zinc-400">You ({pVal})</div>
          <div className="flex justify-center gap-2">
            {playerHand.map((c, i) => <CardView key={i} card={c} />)}
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" disabled={bjDone} onClick={hit} className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-medium text-white disabled:opacity-40 cursor-pointer">Hit</button>
          <button type="button" disabled={bjDone} onClick={stand} className="rounded-lg border border-white/15 bg-white/[0.06] px-6 py-2.5 text-sm font-medium text-zinc-100 disabled:opacity-40 cursor-pointer">Stand</button>
        </div>
      </div>
    );
  }

  if (variant === 'highlow_card') {
    const guess = (dir: 'hi' | 'lo') => {
      const next = drawCard();
      const ok = dir === 'hi' ? next.value >= cardA.value : next.value <= cardA.value;
      setCardA(next);
      if (ok) {
        const ns = streak + 1;
        setStreak(ns);
        onScore(ns);
        sfx.score();
        setMsg(`Streak: ${ns}`);
      } else {
        sfx.lose();
        onFinish({ title: 'Streak Ended', subtitle: `Peak streak: ${streak}`, score: streak, won: false });
      }
    };
    return (
      <div className="flex flex-col items-center gap-5">
        <div className="font-mono-num text-xs text-zinc-300">Streak: {streak}</div>
        <CardView card={cardA} />
        <div className="flex gap-3">
          <button type="button" onClick={() => guess('hi')} className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-5 py-2.5 text-sm text-emerald-100 cursor-pointer">Higher</button>
          <button type="button" onClick={() => guess('lo')} className="rounded-lg bg-rose-500/20 border border-rose-400/40 px-5 py-2.5 text-sm text-rose-100 cursor-pointer">Lower</button>
        </div>
      </div>
    );
  }

  if (variant === 'war') {
    const draw = () => {
      const a = drawCard();
      const b = drawCard();
      setCardA(a);
      setCardB(b);
      if (a.value > b.value) { setYou((y) => { onScore(y + 1); return y + 1; }); setMsg('You take the battle'); sfx.score(); }
      else if (b.value > a.value) { setAi((x) => x + 1); setMsg('AI takes the battle'); sfx.error(); }
      else { setMsg('Stand-off tie'); sfx.click(); }
    };
    return (
      <div className="flex flex-col items-center gap-5">
        <div className="font-mono-num text-xs text-zinc-300">You {you} — {ai} AI</div>
        <div className="flex items-center gap-6">
          <CardView card={cardA} />
          <span className="text-xs text-zinc-500">vs</span>
          <CardView card={cardB} />
        </div>
        <div className="text-xs text-zinc-400">{msg}</div>
        <button type="button" onClick={draw} className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-medium text-white cursor-pointer">Draw Battle</button>
      </div>
    );
  }

  if (variant === 'coin' || variant === 'roulette') {
    const isCoin = variant === 'coin';
    const opts = isCoin ? ['Heads', 'Tails'] : ['Red', 'Black'];
    const call = (choice: string) => {
      const land = opts[Math.floor(Math.random() * 2)];
      if (land === choice) {
        const ns = streak + 1;
        setStreak(ns);
        onScore(ns);
        setMsg(`Landed ${land} — Streak ${ns}`);
        sfx.score();
      } else {
        setStreak(0);
        setMsg(`Landed ${land} — Streak reset`);
        sfx.error();
      }
    };
    return (
      <div className="flex flex-col items-center gap-5 py-4">
        <div className="font-mono-num text-3xl font-semibold text-white">{streak}</div>
        <div className="text-xs text-zinc-400">{msg || 'Pick an outcome to build your streak'}</div>
        <div className="flex gap-3">
          {opts.map((o) => (
            <button key={o} type="button" onClick={() => call(o)} className="rounded-xl border border-white/15 bg-white/[0.05] px-7 py-3 text-sm font-medium text-zinc-100 hover:bg-indigo-500/20 cursor-pointer">
              {o}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'pig_2p') {
    const roll = () => {
      const d = 1 + Math.floor(Math.random() * 6);
      setDieFace(d);
      if (d === 1) {
        setPigPot(0);
        setPigTurn(pigTurn === 0 ? 1 : 0);
        sfx.error();
      } else {
        setPigPot((p) => p + d);
        sfx.pop();
      }
    };
    const hold = () => {
      const next = [...pigScores];
      next[pigTurn] += pigPot;
      setPigScores(next);
      setPigPot(0);
      sfx.score();
      if (next[pigTurn] >= 50) {
        sfx.win();
        onFinish({ title: `Player ${pigTurn + 1} Wins`, subtitle: `Final ${next[0]} – ${next[1]}`, won: true });
      } else {
        setPigTurn(pigTurn === 0 ? 1 : 0);
      }
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="flex w-full justify-between font-mono-num text-sm">
          <span className={pigTurn === 0 ? 'text-indigo-300 font-semibold' : 'text-zinc-400'}>P1: {pigScores[0]}</span>
          <span className="text-zinc-300">Pot: {pigPot}</span>
          <span className={pigTurn === 1 ? 'text-emerald-300 font-semibold' : 'text-zinc-400'}>P2: {pigScores[1]}</span>
        </div>
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] font-mono-num text-4xl font-semibold text-white">
          {dieFace}
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={roll} className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-medium text-white cursor-pointer">Roll</button>
          <button type="button" onClick={hold} className="rounded-lg border border-white/15 bg-white/[0.06] px-6 py-2.5 text-sm font-medium text-zinc-100 cursor-pointer">Hold</button>
        </div>
      </div>
    );
  }

  if (variant === 'yahtzee') {
    const roll = () => {
      if (rollsLeft <= 0) return;
      const next = dice.map(() => 1 + Math.floor(Math.random() * 6));
      setDice(next);
      setRollsLeft((r) => r - 1);
      sfx.flip();
      const total = next.reduce((a, b) => a + b, 0);
      onScore(total);
      setMsg(`Sum: ${total}`);
    };
    return (
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="font-mono-num text-xs text-zinc-300">Rolls left: {rollsLeft} · {msg}</div>
        <div className="flex gap-2">
          {dice.map((d, i) => (
            <div key={i} className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] font-mono-num text-2xl font-semibold text-white">
              {d}
            </div>
          ))}
        </div>
        <button type="button" onClick={roll} disabled={rollsLeft <= 0} className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-medium text-white disabled:opacity-40 cursor-pointer">
          Roll Dice
        </button>
      </div>
    );
  }

  if (variant === 'slots') {
    const spin = () => {
      const next = [0, 1, 2].map(() => Math.floor(Math.random() * SLOT_SYMS.length));
      setReels(next);
      if (next[0] === next[1] && next[1] === next[2]) {
        setYou((y) => { onScore(y + 10); return y + 10; });
        setMsg('Triple Match (+10)');
        sfx.win();
      } else if (next[0] === next[1] || next[1] === next[2] || next[0] === next[2]) {
        setYou((y) => { onScore(y + 2); return y + 2; });
        setMsg('Pair (+2)');
        sfx.score();
      } else {
        setMsg('Try again');
        sfx.move();
      }
    };
    return (
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="font-mono-num text-xs text-zinc-300">Points: {you} · {msg}</div>
        <div className="flex gap-3">
          {reels.map((r, i) => (
            <div key={i} className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-[#0d0f15] text-3xl text-indigo-300">
              {SLOT_SYMS[r]}
            </div>
          ))}
        </div>
        <button type="button" onClick={spin} className="rounded-lg bg-indigo-500 px-7 py-2.5 text-sm font-medium text-white cursor-pointer">Spin</button>
      </div>
    );
  }

  if (variant === 'poker_quiz') {
    const hand = POKER_HANDS[pokerIdx];
    const pick = (label: string) => {
      if (label === hand.label) {
        const ny = you + 1;
        setYou(ny);
        onScore(ny);
        sfx.score();
        setPokerIdx((i) => (i + 1) % POKER_HANDS.length);
      } else sfx.error();
    };
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono-num text-xs text-zinc-300">Score: {you}</div>
        <div className="flex gap-2">
          {hand.cards.map((c, i) => (
            <div key={i} className="flex h-16 w-12 items-center justify-center rounded-lg border border-white/15 bg-zinc-100 font-mono-num text-sm font-bold text-zinc-900">
              {c}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {POKER_HANDS.map((h) => (
            <button key={h.label} type="button" onClick={() => pick(h.label)} className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer">
              {h.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Tripeaks sum-13 pair clear
  const tapCard = (idx: number) => {
    if (triPicked === null) { setTriPicked(idx); sfx.click(); return; }
    if (triPicked === idx) { setTriPicked(null); return; }
    if (triCards[triPicked] + triCards[idx] === 13) {
      const next = triCards.filter((_, i) => i !== idx && i !== triPicked);
      setTriCards(next);
      setTriPicked(null);
      sfx.score();
      if (!next.length) {
        sfx.win();
        onFinish({ title: 'Board Cleared', subtitle: 'All 13-pairs matched.', won: true });
      }
    } else {
      setTriPicked(null);
      sfx.error();
    }
  };
  return (
    <div className="grid w-full max-w-sm grid-cols-4 gap-2">
      {triCards.map((v, i) => (
        <button
          key={i}
          type="button"
          onClick={() => tapCard(i)}
          className={`flex h-16 items-center justify-center rounded-xl border font-mono-num text-xl font-semibold transition cursor-pointer ${
            triPicked === i
              ? 'border-indigo-400 bg-indigo-500/30 text-white'
              : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10'
          }`}
        >
          {v}
        </button>
      ))}
    </div>
  );
};
