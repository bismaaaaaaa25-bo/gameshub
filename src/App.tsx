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
    <div className="min-h-screen bg-[#090a0e] text-[#f2f3f7]">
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
        <div className="border-b border-white/[0.06] md:hidden">
          <div className="flex gap-2 overflow-x-auto px-5 py-3 no-scrollbar">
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
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition ${
                  activeView === id
                    ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                    : 'bg-white/[0.04] text-zinc-400 border border-white/[0.06]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Visual Collections */}
        {activeView === 'catalog' && (
          <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8" aria-label="Featured collections">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-white">Collections</h2>
                <p className="text-xs text-zinc-400">Jump straight into a curated genre</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {([
                {
                  cat: 'arcade' as GameCategory,
                  title: 'Arcade Action',
                  sub: 'Snake · Pong · Flight',
                  img: '/src/assets/images/cover_arcade_action_1798381443281.jpg',
                },
                {
                  cat: 'puzzle' as GameCategory,
                  title: 'Puzzles & Grids',
                  sub: '2048 · Sudoku · Mines',
                  img: '/src/assets/images/cover_puzzle_tiles_1798381443813.jpg',
                },
                {
                  cat: 'board' as GameCategory,
                  title: 'Board & 2-Player',
                  sub: 'Reversi · Checkers · Connect',
                  img: '/src/assets/images/cover_board_strategy_1798381444505.jpg',
                },
                {
                  cat: 'reflex' as GameCategory,
                  title: 'Reflex & Aim',
                  sub: 'Reaction · Stack · Orbit',
                  img: '/src/assets/images/cover_reflex_precision_1798381444106.jpg',
                },
                {
                  cat: 'cards' as GameCategory,
                  title: 'Cards & Dice',
                  sub: 'Blackjack · War · Dice',
                  img: '/src/assets/images/cover_cards_dice_1798381444941.jpg',
                },
              ]).map((item) => (
                <button
                  key={item.cat}
                  type="button"
                  onClick={() => {
                    setCategory(item.cat);
                    scrollToCatalog();
                  }}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/[0.08] bg-[#111319] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] cursor-pointer"
                >
                  <img
                    src={item.img}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090a0e]/95 via-[#090a0e]/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="font-display text-sm font-semibold text-white">{item.title}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-300/80">{item.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Continue playing shelf */}
        {activeView === 'catalog' && recentGames.length > 0 && !query && category === 'all' && (
          <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-sm font-medium text-zinc-300">Continue playing</h2>
              <button
                type="button"
                onClick={() => handleSelectView('recent')}
                className="text-xs text-zinc-500 transition hover:text-zinc-300 cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentGames.slice(0, 4).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => launchGame(g)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#111319] px-4 py-3 text-left transition hover:border-white/[0.16] hover:bg-[#151821] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-medium text-zinc-100">{g.title}</div>
                    <div className="text-[11px] text-zinc-500">
                      {g.categoryLabel} · {g.players}
                    </div>
                  </div>
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: g.accent }}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Main Catalog */}
        <section ref={catalogRef} id="catalog" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
          <div className="flex flex-col gap-5 border-b border-white/[0.06] pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-white">{viewTitle}</h2>
              <p className="mt-1 text-sm text-zinc-400 tabular-nums">
                Showing {filteredGames.length} of {GAMES_CATALOG.length} games
              </p>
            </div>

            {/* Search & Secondary Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search games..."
                  className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#111319] pl-9 pr-8 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-indigo-400/60"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>

              <select
                value={playerFilter}
                onChange={(e) => setPlayerFilter(e.target.value as 'all' | PlayerMode)}
                className="h-10 rounded-lg border border-white/[0.09] bg-[#111319] px-3 text-xs text-zinc-300 outline-none focus:border-indigo-400/60 cursor-pointer"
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
                className="h-10 rounded-lg border border-white/[0.09] bg-[#111319] px-3 text-xs text-zinc-300 outline-none focus:border-indigo-400/60 cursor-pointer"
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
                className="h-10 rounded-lg border border-white/[0.09] bg-[#111319] px-3 text-xs text-zinc-300 outline-none focus:border-indigo-400/60 cursor-pointer"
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
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.09] bg-[#111319] text-zinc-400 transition hover:text-zinc-100 cursor-pointer"
                aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
                title={muted ? 'Unmute sounds' : 'Mute sounds'}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Interactive category segmented bar */}
          <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar" role="tablist" aria-label="Game categories">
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
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
                  }`}
                >
                  <span>{CATEGORY_LABELS[cat]}</span>
                  <span className={`font-mono-num text-[10px] ${active ? 'text-zinc-600' : 'text-zinc-600'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Game Grid */}
          {filteredGames.length > 0 ? (
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] py-16 text-center">
              <p className="font-display text-lg font-medium text-zinc-200">No matching games</p>
              <p className="mt-1 text-sm text-zinc-500">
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
                className="mt-5 rounded-lg bg-white/[0.08] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.14] cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 text-xs text-zinc-500 sm:flex-row sm:px-8">
          <span>© 2026 Vesper · Minimalist Arcade</span>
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
