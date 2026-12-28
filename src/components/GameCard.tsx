import React from 'react';
import { Heart, Play } from 'lucide-react';
import type { GameMeta } from '../types/game';
import { GameCoverArt } from './GameCoverArt';

interface GameCardProps {
  game: GameMeta;
  bestScore?: number;
  isFavorite: boolean;
  onPlay: (game: GameMeta) => void;
  onToggleFavorite: (id: string) => void;
}

export const GameCard: React.FC<GameCardProps> = ({
  game,
  bestScore,
  isFavorite,
  onPlay,
  onToggleFavorite,
}) => {
  const unit = game.scoreUnit ? ` ${game.scoreUnit}` : '';

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-indigo-950/[0.05] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-lg hover:shadow-violet-500/15"
      style={{ borderTop: `3px solid ${game.accent}` }}
    >
      <div className="relative cursor-pointer" onClick={() => onPlay(game)}>
        <GameCoverArt game={game} />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(game.id);
          }}
          className={`absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-20 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition cursor-pointer ${
            isFavorite
              ? 'border-rose-300 bg-rose-500 text-white opacity-100 shadow-sm'
              : 'border-white/30 bg-white/80 text-slate-600 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-white hover:text-rose-500 focus-visible:opacity-100'
          }`}
          aria-label={isFavorite ? `Unfavorite ${game.title}` : `Favorite ${game.title}`}
        >
          <Heart className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium truncate">
          <span className="truncate" style={{ color: game.accent }}>{game.categoryLabel}</span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300">·</span>
          <span className="hidden sm:inline shrink-0 text-slate-500">{game.players}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="shrink-0 text-slate-500">{game.difficulty}</span>
        </div>

        <h3 className="mt-1 sm:mt-1.5 truncate font-display text-[13px] sm:text-[15px] font-semibold tracking-tight text-slate-900 group-hover:text-violet-700 transition-colors">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="w-full truncate text-left focus:outline-none cursor-pointer"
          >
            {game.title}
          </button>
        </h3>

        <p className="mt-1 line-clamp-2 flex-1 text-[11px] sm:text-xs leading-snug sm:leading-relaxed text-slate-500">
          {game.description}
        </p>

        <div className="mt-2.5 sm:mt-4 flex items-center justify-between border-t border-slate-100 pt-2 sm:pt-3">
          <span className="truncate font-mono-num text-[10px] sm:text-[11px] text-slate-500">
            {bestScore !== undefined ? `Best ${bestScore}${unit}` : game.players}
          </span>
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg px-2 py-1 text-[11px] sm:text-xs font-semibold shadow-sm transition-transform hover:scale-105 cursor-pointer"
            style={{
              backgroundColor: game.accent,
              color: ['#fbbf24', '#34d399', '#2dd4bf', '#38bdf8', '#a3e635', '#facc15', '#fb923c', '#60a5fa'].includes(game.accent.toLowerCase())
                ? '#0f172a'
                : '#ffffff',
            }}
          >
            <Play className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-current" />
            Play
          </button>
        </div>
      </div>
    </article>
  );
};
