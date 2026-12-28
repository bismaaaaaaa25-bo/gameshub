import React from 'react';
import { ArrowDownRight } from 'lucide-react';

interface HeroProps {
  totalGames: number;
  totalPlays: number;
  twoPlayerCount: number;
  onExplore: () => void;
}

const HERO_IMAGES = [
  { src: '/src/assets/images/cover_arcade_action_1798381443281.jpg', alt: 'Arcade action game scene' },
  { src: '/src/assets/images/cover_puzzle_tiles_1798381443813.jpg', alt: 'Puzzle tiles game scene' },
  { src: '/src/assets/images/cover_board_strategy_1798381444505.jpg', alt: 'Board strategy game scene' },
  { src: '/src/assets/images/cover_reflex_precision_1798381444106.jpg', alt: 'Reflex precision game scene' },
  { src: '/src/assets/images/cover_cards_dice_1798381444941.jpg', alt: 'Cards and dice game scene' },
  { src: '/src/assets/images/hero_vesper_arcade_1798381444083.jpg', alt: 'Arcade tabletop games showcase' },
  { src: '/src/assets/images/cover_arcade_action_1798381443281.jpg', alt: 'Arcade action highlight' },
  { src: '/src/assets/images/cover_puzzle_tiles_1798381443813.jpg', alt: 'Puzzle grid highlight' },
  { src: '/src/assets/images/cover_reflex_precision_1798381444106.jpg', alt: 'Target reflex highlight' },
  { src: '/src/assets/images/cover_cards_dice_1798381444941.jpg', alt: 'Cards showcase' },
  { src: '/src/assets/images/cover_board_strategy_1798381444505.jpg', alt: 'Board game showcase' },
  { src: '/src/assets/images/hero_vesper_arcade_1798381444083.jpg', alt: 'Vesper arcade showcase' },
];

export const Hero: React.FC<HeroProps> = ({
  totalGames,
  totalPlays,
  twoPlayerCount,
  onExplore,
}) => {
  return (
    <section className="relative overflow-hidden border-b border-violet-200/60 bg-gradient-to-br from-violet-700 via-fuchsia-600 to-sky-500">
      {/* Full-bleed colorful collage wall of real game pictures */}
      <div
        className="pointer-events-none absolute -inset-6 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-6 -rotate-2 scale-105 opacity-90"
        aria-hidden="true"
      >
        {HERO_IMAGES.map((item, idx) => (
          <div
            key={`${item.src}-${idx}`}
            className={`relative overflow-hidden rounded-xl shadow-lg shadow-indigo-950/30 ${
              idx >= 6 ? 'hidden sm:block' : ''
            }`}
          >
            <img
              src={item.src}
              alt={item.alt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* Balanced colorful gradient scrim keeping images clearly visible while ensuring crisp text contrast */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-violet-900/90 via-fuchsia-800/62 to-indigo-900/28"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-950/55 via-transparent to-violet-950/25"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-20">
        <div className="max-w-2xl animate-fade-up">
          <h1
            className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-[3.5rem]"
            style={{ textWrap: 'balance' }}
          >
            Bright design.
            <br />
            Over a hundred ways to play.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/95 drop-shadow-sm sm:mt-5 sm:text-base">
            A vibrant, joyful arcade built for quick solo sessions and local two-player matches.
            Every game launches instantly with colorful arenas, crisp animations, sound, and saved high scores.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-5 sm:mt-8 sm:gap-6">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 shadow-lg shadow-violet-950/25 transition-all duration-150 hover:bg-amber-50 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              Browse Catalog
              <ArrowDownRight className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 text-xs font-medium text-white drop-shadow-sm tabular-nums">
              <span>{totalGames} games</span>
              <span aria-hidden="true" className="text-white/60">·</span>
              <span>{twoPlayerCount} two-player</span>
              {totalPlays > 0 && (
                <>
                  <span aria-hidden="true" className="text-white/60">·</span>
                  <span>{totalPlays} played</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
