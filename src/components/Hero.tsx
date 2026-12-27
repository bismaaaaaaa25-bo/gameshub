import React from 'react';
import { ArrowDownRight } from 'lucide-react';

interface HeroProps {
  totalGames: number;
  totalPlays: number;
  twoPlayerCount: number;
  onExplore: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  totalGames,
  totalPlays,
  twoPlayerCount,
  onExplore,
}) => {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#090a0e]">
      {/* Real studio photography backdrop */}
      <img
        src="/src/assets/images/hero_vesper_arcade_1798381444083.jpg"
        alt="Minimalist dark gaming workspace with subtle obsidian chess and dice silhouettes"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-55"
      />

      {/* Measured contrast scrim ensuring crisp text legibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090a0e] via-[#090a0e]/88 to-[#090a0e]/25"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090a0e] to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl animate-fade-up">
          <h1
            className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
            style={{ textWrap: 'balance' }}
          >
            Quiet design.
            <br />
            Over a hundred ways to play.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300">
            A calm, minimalist dark-mode arcade built for quick solo sessions and local two-player matches.
            Every game launches instantly with crisp animations, synthesized sound, and saved personal bests.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-zinc-950 transition-all duration-150 hover:bg-zinc-200 active:scale-[0.98] cursor-pointer"
            >
              Browse Catalog
              <ArrowDownRight className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 text-xs text-zinc-300 tabular-nums">
              <span>{totalGames} games</span>
              <span aria-hidden="true" className="text-zinc-500">·</span>
              <span>{twoPlayerCount} two-player</span>
              {totalPlays > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-500">·</span>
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
