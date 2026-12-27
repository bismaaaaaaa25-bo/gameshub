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
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#111319] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-white/[0.16]">
      <div className="relative cursor-pointer" onClick={() => onPlay(game)}>
        <GameCoverArt game={game} />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(game.id);
          }}
          className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition cursor-pointer ${
            isFavorite
              ? 'border-rose-400/40 bg-rose-500/20 text-rose-300 opacity-100'
              : 'border-white/10 bg-[#090a0e]/70 text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-white focus-visible:opacity-100'
          }`}
          aria-label={isFavorite ? `Unfavorite ${game.title}` : `Favorite ${game.title}`}
        >
          <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
          <span>{game.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{game.players}</span>
          <span aria-hidden="true">·</span>
          <span>{game.difficulty}</span>
        </div>

        <h3 className="mt-1.5 font-display text-[15px] font-semibold tracking-tight text-zinc-100 group-hover:text-white">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="text-left focus:outline-none cursor-pointer"
          >
            {game.title}
          </button>
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-zinc-400">
          {game.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
          <span className="font-mono-num text-[11px] text-zinc-500">
            {bestScore !== undefined ? `Best ${bestScore}${unit}` : 'Instant play'}
          </span>
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
            style={{ color: game.accent }}
          >
            <Play className="h-3 w-3 fill-current" />
            Play
          </button>
        </div>
      </div>
    </article>
  );
};
