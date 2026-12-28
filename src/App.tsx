import { useCallback, useMemo, useRef, useState } from 'react';
import { Search, Volume2, VolumeX, X } from 'lucide-react';
import { GameCard } from './components/GameCard';
import { Header, type NavSection } from './components/Header';
import { Hero } from './components/Hero';
import { CATEGORY_LABELS, GAMES_CATALOG } from './data/catalog';
import { GameStage } from './games/GameStage';
import { isMuted, sfx, toggleMuted } from './lib/audio';
import {
  loadArcadeState,
  recordGamePlay,
  recordHighScore,
  toggleFavoriteGame,
} from './lib/storage';
import type { GameCategory, GameDifficulty, GameMeta, PlayerMode, StoredArcadeState } from './types/game';

type SortOption = 'curated' | 'alpha' | 'played' | 'difficulty';

const DIFF_ORDER: Record<GameDifficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

const CATEGORIES: ('all' | GameCategory)[] = [
  'all',
  'arcade',
  'puzzle',
  'board',
  'reflex',
  'word',
  'math',
  'cards',
];

const CATEGORY_ACTIVE_STYLES: Record<'all' | GameCategory, string> = {
  all: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/25',
  arcade: 'bg-violet-600 text-white shadow-md shadow-violet-500/25',
  puzzle: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25',
  board: 'bg-rose-600 text-white shadow-md shadow-rose-500/25',
  reflex: 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25',
  word: 'bg-sky-600 text-white shadow-md shadow-sky-500/25',
  math: 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25',
  cards: 'bg-fuchsia-600 text-white shadow-md shadow-fuchsia-500/25',
};

export default function App() {
  const [arcade, setArcade] = useState<StoredArcadeState>(() => loadArcadeState());
  const [muted, setMuted] = useState<boolean>(() => isMuted());
  const [activeView, setActiveView] = useState<NavSection>('catalog');
  const [category, setCategory] = useState<'all' | GameCategory>('all');
  const [playerFilter, setPlayerFilter] = useState<'all' | PlayerMode>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | GameDifficulty>('all');
  const [sortBy, setSortBy] = useState<SortOption>('curated');
  const [query, setQuery] = useState('');
  const [activeGame, setActiveGame] = useState<GameMeta | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);

  const twoPlayerCount = useMemo(
    () => GAMES_CATALOG.filter((g) => g.players === '2 Players').length,
    []
  );

  const scrollToCatalog = useCallback(() => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectView = useCallback(
    (view: NavSection) => {
      setActiveView(view);
      if (view === 'two_player') {
        setPlayerFilter('2 Players');
        setCategory('all');
      } else {
        setPlayerFilter('all');
      }
      scrollToCatalog();
    },
    [scrollToCatalog]
  );

  const launchGame = useCallback((game: GameMeta) => {
    sfx.click();
    setActiveGame(game);
    setArcade(recordGamePlay(game.id));
  }, []);

  const handleRandomPlay = useCallback(() => {
    const pool = activeGame
      ? GAMES_CATALOG.filter((g) => g.id !== activeGame.id)
      : GAMES_CATALOG;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) launchGame(pick);
  }, [activeGame, launchGame]);

  const handleToggleFavorite = useCallback((id: string) => {
    sfx.click();
    setArcade(toggleFavoriteGame(id));
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = toggleMuted();
    setMuted(next);
  }, []);

  const handleScoreUpdate = useCallback((game: GameMeta, score: number): boolean => {
    const { state, isNewBest } = recordHighScore(game.id, score, Boolean(game.lowerIsBetter));
    setArcade(state);
    return isNewBest;
  }, []);

  const recentGames = useMemo(() => {
    return arcade.recent
      .map((id) => GAMES_CATALOG.find((g) => g.id === id))
      .filter((g): g is GameMeta => Boolean(g));
  }, [arcade.recent]);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = GAMES_CATALOG.filter((game) => {
      if (activeView === 'favorites' && !arcade.favorites.includes(game.id)) return false;
      if (activeView === 'recent' && !arcade.recent.includes(game.id)) return false;
      if (category !== 'all' && game.category !== category) return false;
      if (playerFilter !== 'all' && game.players !== playerFilter) return false;
      if (difficultyFilter !== 'all' && game.difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${game.title} ${game.categoryLabel} ${game.description} ${game.players} ${game.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (activeView === 'recent' && sortBy === 'curated') {
      list = [...list].sort((a, b) => arcade.recent.indexOf(a.id) - arcade.recent.indexOf(b.id));
    } else if (sortBy === 'alpha') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'played') {
      list = [...list].sort((a, b) => (arcade.playCounts[b.id] || 0) - (arcade.playCounts[a.id] || 0));
    } else if (sortBy === 'difficulty') {
      list = [...list].sort((a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
    }
    return list;
  }, [
    activeView,
    arcade.favorites,
    arcade.playCounts,
    arcade.recent,
    category,
    difficultyFilter,
    playerFilter,
    query,
    sortBy,
  ]);

  const viewTitle =
    activeView === 'favorites'
      ? 'Favorites'
      : activeView === 'recent'
      ? 'Recently Played'
      : activeView === 'two_player'
      ? 'Local Two-Player'
      : 'Game Library';

  return (
    <div className="min-h-screen text-slate-900">
      <Header
        activeView={activeView}
        onSelectView={handleSelectView}
        onRandomPlay={handleRandomPlay}
      />

      <main>
        <Hero
          totalGames={GAMES_CATALOG.length}
          totalPlays={arcade.totalPlays}
          twoPlayerCount={twoPlayerCount}
          onExplore={scrollToCatalog}
        />

        {/* Mobile view switcher */}
        <div className="border-b border-violet-200/60 bg-white/60 backdrop-blur-md md:hidden">
          <div className="flex gap-2 overflow-x-auto px-3.5 py-2.5 no-scrollbar">
            {([
              ['catalog', 'All'],
              ['two_player', '2-Player'],
              ['favorites', 'Favorites'],
              ['recent', 'Recent'],
            ] as [NavSection, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectView(id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  activeView === id
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white shadow-sm shadow-violet-500/25'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:border-violet-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Visual Collections */}
        {activeView === 'catalog' && (
          <section className="mx-auto max-w-7xl px-3.5 pt-8 sm:px-8 sm:pt-10" aria-label="Featured collections">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">Collections</h2>
                <p className="text-xs text-slate-500">Jump straight into a curated genre</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {([
                {
                  cat: 'arcade' as GameCategory,
                  title: 'Arcade Action',
                  sub: 'Snake · Pong · Flight',
                  img: '/src/assets/images/cover_arcade_action_1798381443281.jpg',
                  scrim: 'from-violet-900/90 via-violet-800/35 to-fuchsia-500/15',
                },
                {
                  cat: 'puzzle' as GameCategory,
                  title: 'Puzzles & Grids',
                  sub: '2048 · Sudoku · Mines',
                  img: '/src/assets/images/cover_puzzle_tiles_1798381443813.jpg',
                  scrim: 'from-emerald-900/90 via-teal-800/35 to-cyan-400/15',
                },
                {
                  cat: 'board' as GameCategory,
                  title: 'Board & 2-Player',
                  sub: 'Reversi · Checkers · Connect',
                  img: '/src/assets/images/cover_board_strategy_1798381444505.jpg',
                  scrim: 'from-rose-900/90 via-pink-800/35 to-amber-400/15',
                },
                {
                  cat: 'reflex' as GameCategory,
                  title: 'Reflex & Aim',
                  sub: 'Reaction · Stack · Orbit',
                  img: '/src/assets/images/cover_reflex_precision_1798381444106.jpg',
                  scrim: 'from-sky-900/90 via-blue-800/35 to-indigo-400/15',
                },
                {
                  cat: 'cards' as GameCategory,
                  title: 'Cards & Dice',
                  sub: 'Blackjack · War · Dice',
                  img: '/src/assets/images/cover_cards_dice_1798381444941.jpg',
                  scrim: 'from-amber-900/90 via-orange-700/35 to-fuchsia-400/15',
                },
              ]).map((item) => (
                <button
                  key={item.cat}
                  type="button"
                  onClick={() => {
                    setCategory(item.cat);
                    scrollToCatalog();
                  }}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/80 bg-white shadow-md shadow-indigo-950/10 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/20 cursor-pointer"
                >
                  <img
                    src={item.img}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${item.scrim}`} />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="font-display text-sm font-bold text-white drop-shadow-sm">{item.title}</div>
                    <div className="mt-0.5 text-[11px] text-white/85">{item.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Continue playing shelf */}
        {activeView === 'catalog' && recentGames.length > 0 && !query && category === 'all' && (
          <section className="mx-auto max-w-7xl px-3.5 pt-8 sm:px-8 sm:pt-10">
            <div className="mb-3 sm:mb-4 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-800">Continue playing</h2>
              <button
                type="button"
                onClick={() => handleSelectView('recent')}
                className="text-xs font-medium text-violet-600 transition hover:text-violet-800 cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              {recentGames.slice(0, 4).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => launchGame(g)}
                  className="flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-2.5 sm:px-4 sm:py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-[13px] sm:text-sm font-semibold text-slate-900">{g.title}</div>
                    <div className="truncate text-[10px] sm:text-[11px] text-slate-500">
                      {g.categoryLabel} · {g.players}
                    </div>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: g.accent }}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Main Catalog */}
        <section ref={catalogRef} id="catalog" className="mx-auto max-w-7xl px-3.5 py-10 sm:px-8 sm:py-14">
          <div className="flex flex-col gap-5 border-b border-violet-200/70 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">{viewTitle}</h2>
              <p className="mt-1 text-sm text-slate-500 tabular-nums">
                Showing {filteredGames.length} of {GAMES_CATALOG.length} games
              </p>
            </div>

            {/* Search & Secondary Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search games..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>

              <select
                value={playerFilter}
                onChange={(e) => setPlayerFilter(e.target.value as 'all' | PlayerMode)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm outline-none focus:border-violet-400 cursor-pointer"
                aria-label="Filter by player mode"
              >
                <option value="all">All modes</option>
                <option value="1 Player">Solo</option>
                <option value="2 Players">2 Players</option>
                <option value="vs AI">vs AI</option>
              </select>

              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'all' | GameDifficulty)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm outline-none focus:border-violet-400 cursor-pointer"
                aria-label="Filter by difficulty"
              >
                <option value="all">All levels</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm outline-none focus:border-violet-400 cursor-pointer"
                aria-label="Sort games"
              >
                <option value="curated">Curated</option>
                <option value="alpha">A – Z</option>
                <option value="played">Most played</option>
                <option value="difficulty">Difficulty</option>
              </select>

              <button
                type="button"
                onClick={handleToggleMute}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-violet-300 hover:text-violet-700 cursor-pointer"
                aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
                title={muted ? 'Unmute sounds' : 'Mute sounds'}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Interactive category segmented bar */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar" role="tablist" aria-label="Game categories">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              const count =
                cat === 'all'
                  ? GAMES_CATALOG.length
                  : GAMES_CATALOG.filter((g) => g.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? CATEGORY_ACTIVE_STYLES[cat]
                      : 'border border-slate-200/80 bg-white/90 text-slate-600 hover:border-violet-300 hover:text-violet-700 shadow-sm'
                  }`}
                >
                  <span>{CATEGORY_LABELS[cat]}</span>
                  <span className={`font-mono-num text-[10px] ${active ? 'opacity-80' : 'text-slate-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Game Grid */}
          {filteredGames.length > 0 ? (
            <div className="mt-6 sm:mt-7 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  bestScore={arcade.highScores[game.id]}
                  isFavorite={arcade.favorites.includes(game.id)}
                  onPlay={launchGame}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-dashed border-violet-300 bg-white/70 py-16 text-center">
              <p className="font-display text-lg font-semibold text-slate-800">No matching games</p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search or switching back to the full catalog.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveView('catalog');
                  setCategory('all');
                  setPlayerFilter('all');
                  setDifficultyFilter('all');
                  setQuery('');
                }}
                className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-violet-200/70 bg-white/70 backdrop-blur-sm py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-8">
          <span className="font-semibold text-slate-700">© 2026 Vesper · Colorful Arcade</span>
          <span>All {GAMES_CATALOG.length} games run locally in your browser · Progress saved automatically</span>
        </div>
      </footer>

      {activeGame && (
        <GameStage
          game={activeGame}
          bestScore={arcade.highScores[activeGame.id]}
          isFavorite={arcade.favorites.includes(activeGame.id)}
          muted={muted}
          onToggleMute={handleToggleMute}
          onToggleFavorite={handleToggleFavorite}
          onScoreUpdate={handleScoreUpdate}
          onClose={() => setActiveGame(null)}
          onRandomGame={handleRandomPlay}
        />
      )}
    </div>
  );
}
