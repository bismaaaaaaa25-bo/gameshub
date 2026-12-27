import React, { useEffect, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

const WORDS_5 = ['CRANE', 'SLATE', 'ORBIT', 'PRISM', 'FLARE', 'BLADE', 'GHOST', 'QUILT', 'STORM', 'PULSE', 'VAPOR', 'EMBER', 'CHIME', 'DRIFT', 'KRAFT'];
const WORDS_6 = ['PLANET', 'VECTOR', 'CHROME', 'VELVET', 'COBALT', 'CIPHER', 'SOCKET', 'MIRAGE', 'SILVER', 'BEACON', 'GALAXY', 'QUARTZ'];

const SENTENCES = [
  'minimalist design rewards clarity and deliberate contrast',
  'precision timing turns fleeting moments into mastery',
  'every calm interface hides thoughtful engineering beneath',
  'sharp focus outperforms frantic speed in long sessions',
];

const CODE_SNIPPETS = [
  'const sum = arr.reduce((a, b) => a + b, 0);',
  'if (!node) return null; return node.next;',
  'export type Mode = "solo" | "local" | "ai";',
  'const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));',
];

interface TriviaQ { q: string; a: string[]; c: number; }

const TRIVIA_BANKS: Record<string, TriviaQ[]> = {
  trivia_sci: [
    { q: 'What is the chemical symbol for Tungsten?', a: ['Tu', 'W', 'Tg', 'Tn'], c: 1 },
    { q: 'Which planet has the shortest day?', a: ['Mercury', 'Mars', 'Jupiter', 'Venus'], c: 2 },
    { q: 'What powerhouse organelle makes ATP?', a: ['Ribosome', 'Mitochondrion', 'Golgi', 'Lysosome'], c: 1 },
    { q: 'Speed of light in vacuum is roughly?', a: ['300,000 km/s', '150,000 km/s', '30,000 km/s', '3,000 km/s'], c: 0 },
    { q: 'Which gas makes up ~78% of Earth atmosphere?', a: ['Oxygen', 'Argon', 'Nitrogen', 'Carbon Dioxide'], c: 2 },
    { q: 'Absolute zero in Celsius is?', a: ['-100°C', '-273.15°C', '-320°C', '-459.67°C'], c: 1 },
  ],
  trivia_geo: [
    { q: 'Capital of Iceland?', a: ['Oslo', 'Nuuk', 'Reykjavik', 'Helsinki'], c: 2 },
    { q: 'Longest river in South America?', a: ['Orinoco', 'Parana', 'Amazon', 'Magdalena'], c: 2 },
    { q: 'Which country has the most natural lakes?', a: ['Russia', 'Canada', 'Brazil', 'Finland'], c: 1 },
    { q: 'Mount Kilimanjaro is in which country?', a: ['Kenya', 'Ethiopia', 'Tanzania', 'Uganda'], c: 2 },
    { q: 'Smallest independent country by area?', a: ['Monaco', 'Vatican City', 'San Marino', 'Malta'], c: 1 },
    { q: 'Which sea is saltiest?', a: ['Red Sea', 'Black Sea', 'Dead Sea', 'Baltic Sea'], c: 2 },
  ],
  trivia_hist: [
    { q: 'Year the printing press reached Europe via Gutenberg?', a: ['1390', '1440', '1512', '1605'], c: 1 },
    { q: 'Ancient city buried by Vesuvius in 79 CE?', a: ['Carthage', 'Ostia', 'Pompeii', 'Ephesus'], c: 2 },
    { q: 'First woman to win a Nobel Prize?', a: ['Rosalind Franklin', 'Marie Curie', 'Ada Lovelace', 'Lise Meitner'], c: 1 },
    { q: 'Which empire built Machu Picchu?', a: ['Aztec', 'Maya', 'Inca', 'Olmec'], c: 2 },
    { q: 'Magna Carta was sealed in what year?', a: ['1066', '1215', '1348', '1492'], c: 1 },
    { q: 'The Rosetta Stone helped decipher?', a: ['Linear B', 'Cuneiform', 'Hieroglyphs', 'Runes'], c: 2 },
  ],
  trivia_tech: [
    { q: 'Who wrote the first algorithm for Babbage’s engine?', a: ['Grace Hopper', 'Ada Lovelace', 'Alan Turing', 'Ken Thompson'], c: 1 },
    { q: 'HTTP status code 418 means?', a: ['Not Found', 'Timeout', 'I am a teapot', 'Conflict'], c: 2 },
    { q: 'What does CSS stand for?', a: ['Cascading Style Sheets', 'Core Script System', 'Color Syntax Spec', 'Clean Sheet Style'], c: 0 },
    { q: 'Binary representation of decimal 13?', a: ['1011', '1101', '1110', '1001'], c: 1 },
    { q: 'Creator of the Linux kernel?', a: ['Dennis Ritchie', 'Linus Torvalds', 'Richard Stallman', 'Bjarne Stroustrup'], c: 1 },
    { q: 'Which port is default for HTTPS?', a: ['22', '80', '443', '8080'], c: 2 },
  ],
  trivia_arts: [
    { q: 'Who painted The Starry Night?', a: ['Monet', 'Van Gogh', 'Cezanne', 'Klimt'], c: 1 },
    { q: 'Author of 1984 and Animal Farm?', a: ['Aldous Huxley', 'George Orwell', 'Ray Bradbury', 'H.G. Wells'], c: 1 },
    { q: 'How many strings on a standard violin?', a: ['4', '5', '6', '8'], c: 0 },
    { q: 'Director of Spirited Away?', a: ['Makoto Shinkai', 'Hayao Miyazaki', 'Satoshi Kon', 'Isao Takahata'], c: 1 },
    { q: 'The Louvre museum is in?', a: ['Rome', 'Madrid', 'Paris', 'Vienna'], c: 2 },
    { q: 'Which composer wrote Moonlight Sonata?', a: ['Mozart', 'Chopin', 'Beethoven', 'Bach'], c: 2 },
  ],
};

export const WordTriviaFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // wordle_5 | wordle_6 | hangman | scramble | anagram | typing | typing_code | wordsearch | vowel | trivia_*

  const isWordle = variant === 'wordle_5' || variant === 'wordle_6';
  const isTrivia = variant.startsWith('trivia_');
  const wordLen = variant === 'wordle_6' ? 6 : 5;

  const [target, setTarget] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [scrambled, setScrambled] = useState('');
  const [score, setScore] = useState(0);
  const [promptText, setPromptText] = useState('');
  const [startTime, setStartTime] = useState<number>(0);

  // Trivia
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  // Word search tiny 6x6
  const WS_WORDS = ['ECHO', 'GRID', 'NODE', 'WAVE'];
  const [wsGrid, setWsGrid] = useState<string[][]>([]);
  const [wsFound, setWsFound] = useState<string[]>([]);
  const [wsPicked, setWsPicked] = useState<number[]>([]);

  useEffect(() => {
    setInput('');
    setGuesses([]);
    setGuessedLetters([]);
    setScore(0);
    setQIdx(0);
    setSelectedOpt(null);
    setWsFound([]);
    setWsPicked([]);
    setStartTime(0);

    if (isWordle) {
      const pool = wordLen === 6 ? WORDS_6 : WORDS_5;
      setTarget(pool[Math.floor(Math.random() * pool.length)]);
      onStatus(`Guess the ${wordLen}-letter word in 6 tries`);
    } else if (variant === 'hangman') {
      const w = WORDS_6[Math.floor(Math.random() * WORDS_6.length)];
      setTarget(w);
      onStatus('Guess one letter at a time · 6 misses allowed');
    } else if (variant === 'scramble' || variant === 'anagram') {
      const pool = variant === 'anagram' ? WORDS_6 : WORDS_5;
      const w = pool[Math.floor(Math.random() * pool.length)];
      setTarget(w);
      setScrambled(w.split('').sort(() => Math.random() - 0.5).join(''));
      onStatus('Unscramble the letters');
    } else if (variant === 'vowel') {
      const w = WORDS_6[Math.floor(Math.random() * WORDS_6.length)];
      setTarget(w);
      setScrambled(w.replace(/[AEIOU]/g, '_'));
      onStatus('Restore the missing vowels');
    } else if (variant === 'typing' || variant === 'typing_code') {
      const pool = variant === 'typing_code' ? CODE_SNIPPETS : SENTENCES;
      setPromptText(pool[Math.floor(Math.random() * pool.length)]);
      onStatus('Start typing to begin timer');
    } else if (variant === 'wordsearch') {
      const g = Array.from({ length: 6 }, () =>
        Array.from({ length: 6 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26)))
      );
      'ECHO'.split('').forEach((ch, i) => { g[0][i] = ch; });
      'GRID'.split('').forEach((ch, i) => { g[2][i + 1] = ch; });
      'NODE'.split('').forEach((ch, i) => { g[4][i + 2] = ch; });
      'WAVE'.split('').forEach((ch, i) => { g[i + 1][0] = ch; });
      setWsGrid(g);
      onStatus('Find all 4 hidden words');
    } else if (isTrivia) {
      onStatus('Select the right answer');
    }
  }, [isTrivia, isWordle, onStatus, restartSignal, variant, wordLen]);

  if (isWordle) {
    const submitGuess = (e: React.FormEvent) => {
      e.preventDefault();
      const g = input.trim().toUpperCase();
      if (g.length !== wordLen) return;
      const next = [...guesses, g];
      setGuesses(next);
      setInput('');
      if (g === target) {
        onScore(7 - next.length);
        sfx.win();
        onFinish({ title: 'Solved', subtitle: `Guessed ${target} in ${next.length}/6.`, score: 7 - next.length, won: true });
      } else if (next.length >= 6) {
        sfx.lose();
        onFinish({ title: 'Out of Guesses', subtitle: `The word was ${target}.`, won: false });
      } else {
        sfx.flip();
      }
    };

    const getCellClass = (guess: string, idx: number) => {
      const ch = guess[idx];
      if (target[idx] === ch) return 'bg-emerald-500/80 border-emerald-400 text-white';
      if (target.includes(ch)) return 'bg-amber-500/75 border-amber-400 text-zinc-950';
      return 'bg-zinc-800 border-white/10 text-zinc-300';
    };

    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="flex gap-1.5">
              {Array.from({ length: wordLen }).map((__, c) => {
                const g = guesses[r];
                return (
                  <div
                    key={c}
                    className={`flex h-11 w-11 items-center justify-center rounded-lg border font-mono-num text-lg font-semibold ${
                      g ? getCellClass(g, c) : 'border-white/10 bg-white/[0.03] text-zinc-500'
                    }`}
                  >
                    {g ? g[c] : ''}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <form onSubmit={submitGuess} className="flex w-full gap-2">
          <input
            value={input}
            maxLength={wordLen}
            onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
            placeholder={`${wordLen} letters...`}
            className="flex-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2.5 font-mono-num text-sm uppercase tracking-widest text-white outline-none focus:border-indigo-400"
          />
          <button type="submit" className="rounded-lg bg-indigo-500 px-4 text-xs font-medium text-white hover:bg-indigo-400 cursor-pointer">
            Guess
          </button>
        </form>
      </div>
    );
  }

  if (variant === 'hangman') {
    const misses = guessedLetters.filter((l) => !target.includes(l)).length;
    const masked = target.split('').map((c) => (guessedLetters.includes(c) ? c : '_')).join(' ');
    const guessLetter = (letter: string) => {
      if (guessedLetters.includes(letter)) return;
      const next = [...guessedLetters, letter];
      setGuessedLetters(next);
      if (target.includes(letter)) sfx.score();
      else sfx.error();

      const won = target.split('').every((c) => next.includes(c));
      const newMisses = next.filter((l) => !target.includes(l)).length;
      if (won) {
        onScore(6 - newMisses);
        sfx.win();
        onFinish({ title: 'Word Saved', subtitle: `Answer: ${target}`, score: 6 - newMisses, won: true });
      } else if (newMisses >= 6) {
        sfx.lose();
        onFinish({ title: 'Out of Tries', subtitle: `The word was ${target}.`, won: false });
      }
    };
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="font-mono-num text-xs text-zinc-400">Misses: {misses} / 6</div>
        <div className="font-mono-num text-3xl tracking-[0.25em] text-white">{masked}</div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => {
            const used = guessedLetters.includes(ch);
            return (
              <button
                key={ch}
                type="button"
                disabled={used}
                onClick={() => guessLetter(ch)}
                className={`h-9 w-9 rounded-md border font-mono-num text-xs font-medium cursor-pointer transition ${
                  used
                    ? target.includes(ch)
                      ? 'border-emerald-400/30 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/5 bg-white/[0.02] text-zinc-600'
                    : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10'
                }`}
              >
                {ch}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'scramble' || variant === 'anagram' || variant === 'vowel') {
    const submit = (e: React.FormEvent) => {
      e.preventDefault();
      if (input.trim().toUpperCase() === target) {
        const ns = score + 1;
        setScore(ns);
        onScore(ns);
        sfx.score();
        setInput('');
        const pool = variant === 'scramble' ? WORDS_5 : WORDS_6;
        const w = pool[Math.floor(Math.random() * pool.length)];
        setTarget(w);
        setScrambled(variant === 'vowel' ? w.replace(/[AEIOU]/g, '_') : w.split('').sort(() => Math.random() - 0.5).join(''));
      } else {
        sfx.error();
      }
    };
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-5 py-3">
        <div className="font-mono-num text-xs text-zinc-300">Solved: {score}</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 font-mono-num text-3xl tracking-[0.22em] text-indigo-200">
          {scrambled}
        </div>
        <form onSubmit={submit} className="flex w-full gap-2">
          <input
            value={input}
            autoFocus
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="Type full word..."
            className="flex-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2.5 font-mono-num text-sm uppercase tracking-wider text-white outline-none focus:border-indigo-400"
          />
          <button type="submit" className="rounded-lg bg-indigo-500 px-4 text-xs font-medium text-white hover:bg-indigo-400 cursor-pointer">
            Check
          </button>
        </form>
      </div>
    );
  }

  if (variant === 'typing' || variant === 'typing_code') {
    const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (!startTime && val.length > 0) setStartTime(performance.now());
      setInput(val);
      if (val === promptText) {
        const elapsedMin = Math.max(0.02, (performance.now() - (startTime || performance.now())) / 60000);
        const words = promptText.split(' ').length;
        const wpm = Math.round(words / elapsedMin);
        onScore(wpm);
        sfx.win();
        onFinish({ title: `${wpm} WPM`, subtitle: 'Exact match completed.', score: wpm, scoreLabel: `${wpm} wpm`, won: true });
      }
    };
    return (
      <div className="flex w-full max-w-lg flex-col gap-4 py-2">
        <div className="rounded-xl border border-white/10 bg-[#0d0f15] p-4 font-mono-num text-sm leading-relaxed">
          {promptText.split('').map((ch, i) => (
            <span
              key={i}
              className={
                i >= input.length
                  ? 'text-zinc-500'
                  : input[i] === ch
                  ? 'text-emerald-300'
                  : 'text-rose-400 underline'
              }
            >
              {ch}
            </span>
          ))}
        </div>
        <input
          value={input}
          autoFocus
          onChange={onChange}
          placeholder="Start typing..."
          className="w-full rounded-lg border border-white/15 bg-white/[0.05] px-4 py-3 font-mono-num text-sm text-white outline-none focus:border-indigo-400"
        />
      </div>
    );
  }

  if (variant === 'wordsearch') {
    const tap = (idx: number) => {
      const next = wsPicked.includes(idx) ? wsPicked.filter((x) => x !== idx) : [...wsPicked, idx];
      setWsPicked(next);
      sfx.click();
      const letters = next.map((i) => wsGrid[Math.floor(i / 6)]?.[i % 6] || '').join('');
      const hit = WS_WORDS.find((w) => !wsFound.includes(w) && (w === letters || w.split('').reverse().join('') === letters));
      if (hit) {
        const nf = [...wsFound, hit];
        setWsFound(nf);
        setWsPicked([]);
        onScore(nf.length);
        sfx.score();
        if (nf.length === WS_WORDS.length) {
          sfx.win();
          onFinish({ title: 'All Words Found', subtitle: 'Grid complete.', score: nf.length, won: true });
        }
      }
    };
    return (
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-2 text-xs font-mono-num">
          {WS_WORDS.map((w) => (
            <span key={w} className={wsFound.includes(w) ? 'text-emerald-400 line-through' : 'text-zinc-400'}>{w}</span>
          ))}
        </div>
        <div className="grid w-full grid-cols-6 gap-1 rounded-xl border border-white/10 bg-[#0d0f15] p-2">
          {wsGrid.flat().map((ch, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => tap(idx)}
              className={`flex aspect-square items-center justify-center rounded-md font-mono-num text-sm font-medium cursor-pointer transition ${
                wsPicked.includes(idx)
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white/[0.04] text-zinc-200 hover:bg-white/[0.1]'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Trivia bank
  const bank = TRIVIA_BANKS[variant] || TRIVIA_BANKS.trivia_sci;
  const q = bank[qIdx];
  const answer = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const correct = idx === q.c;
    const ns = correct ? score + 1 : score;
    if (correct) { setScore(ns); onScore(ns); sfx.score(); }
    else sfx.error();

    window.setTimeout(() => {
      setSelectedOpt(null);
      if (qIdx + 1 >= bank.length) {
        sfx.win();
        onFinish({ title: `${ns} / ${bank.length}`, subtitle: 'Quiz completed.', score: ns, won: ns >= Math.ceil(bank.length / 2) });
      } else {
        setQIdx(qIdx + 1);
      }
    }, 650);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4 py-2">
      <div className="flex justify-between font-mono-num text-xs text-zinc-400">
        <span>Question {qIdx + 1} / {bank.length}</span>
        <span>Score: {score}</span>
      </div>
      <h3 className="font-display text-lg font-medium leading-snug text-white">{q.q}</h3>
      <div className="grid gap-2">
        {q.a.map((opt, idx) => {
          let cls = 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]';
          if (selectedOpt !== null) {
            if (idx === q.c) cls = 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100';
            else if (idx === selectedOpt) cls = 'border-rose-400/60 bg-rose-500/20 text-rose-100';
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(idx)}
              className={`rounded-xl border px-4 py-3 text-left text-sm transition cursor-pointer ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};
