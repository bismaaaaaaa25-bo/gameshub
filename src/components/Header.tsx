import React from 'react';
import { Shuffle } from 'lucide-react';

export type NavSection = 'catalog' | 'two_player' | 'favorites' | 'recent';

interface HeaderProps {
  activeView: NavSection;
  onSelectView: (view: NavSection) => void;
  onRandomPlay: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeView, onSelectView, onRandomPlay }) => {
  const navItems: { id: NavSection; label: string }[] = [
    { id: 'catalog', label: 'Catalog' },
    { id: 'two_player', label: 'Two-Player' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'recent', label: 'Recent' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-violet-200/70 bg-white/80 backdrop-blur-xl shadow-sm shadow-violet-500/5">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectView('catalog');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer"
        >
          Vesper
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-violet-700 font-semibold' : 'text-slate-600 hover:text-violet-600'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2.5px] rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onRandomPlay}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-violet-500/25 transition-all duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Play Random
        </button>
      </div>
    </header>
  );
};
