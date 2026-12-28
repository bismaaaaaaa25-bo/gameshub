import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Heart, Maximize2, Minimize2, RotateCcw, Shuffle, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { GameCoverArt } from '../components/GameCoverArt';
import { sfx } from '../lib/audio';
import { getGameVisualTheme, getPatternStyle } from '../lib/gameThemes';
import type { GameMeta } from '../types/game';
import { GameRenderer } from './GameRenderer';

interface FinishState {
  title: string;
  subtitle?: string;
  score?: number;
  scoreLabel?: string;
  won?: boolean;
  isNewBest?: boolean;
}

interface GameStageProps {
  game: GameMeta;
  bestScore?: number;
  isFavorite: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onToggleFavorite: (id: string) => void;
  onScoreUpdate: (game: GameMeta, score: number) => boolean;
  onClose: () => void;
  onRandomGame: () => void;
}

export const GameStage: React.FC<GameStageProps> = ({
  game,
  bestScore,
  isFavorite,
  muted,
  onToggleMute,
  onToggleFavorite,
  onScoreUpdate,
  onClose,
  onRandomGame,
}) => {
  const [status, setStatus] = useState('Ready');
  const [restartSignal, setRestartSignal] = useState(0);
  const [finish, setFinish] = useState<FinishState | null>(null);
  const [expanded, setExpanded] = useState(false);

  const theme = useMemo(() => getGameVisualTheme(game), [game]);
  const patternStyle = useMemo(
    () => getPatternStyle(theme.pattern, theme.accent),
    [theme.accent, theme.pattern]
  );

  useEffect(() => {
    setFinish(null);
    setStatus('Ready');
    setRestartSignal((n) => n + 1);
  }, [game.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleRestart = useCallback(() => {
    sfx.click();
    setFinish(null);
    setRestartSignal((n) => n + 1);
  }, []);

  const handleScore = useCallback(
    (score: number) => {
      onScoreUpdate(game, score);
    },
    [game, onScoreUpdate]
  );

  const handleFinish = useCallback(
    (result: { title: string; subtitle?: string; score?: number; scoreLabel?: string; won?: boolean }) => {
      let isNewBest = false;
      if (result.score !== undefined) {
        isNewBest = onScoreUpdate(game, result.score);
      }
      setFinish({ ...result, isNewBest });
    },
    [game, onScoreUpdate]
  );

  const unit = game.scoreUnit ? ` ${game.scoreUnit}` : '';

  const hudFontClass =
    theme.hudStyle === 'terminal'
      ? 'font-mono-num tracking-wide'
      : theme.hudStyle === 'editorial'
      ? 'font-display tracking-tight'
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/50 p-3 sm:p-6 backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-title"
    >
      <div
        className={`relative flex w-full flex-col overflow-hidden rounded-2xl border-2 shadow-2xl shadow-violet-950/35 animate-modal-in transition-all duration-200 ${
          expanded ? 'h-full max-w-6xl' : 'max-h-[92vh] max-w-3xl'
        }`}
        style={{
          backgroundColor: theme.stageBg,
          borderColor: theme.borderTint,
        }}
      >
        {/* Top colorful accent bar unique to each game */}
        <div
          className="h-[4px] w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${theme.accent}, ${theme.secondaryAccent}, ${theme.accent})`,
          }}
        />

        {/* Stage Header */}
        <div
          className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3 sm:px-5"
          style={{ backgroundColor: theme.headerBg }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <GameCoverArt game={game} compact />
            <div className="min-w-0">
              <h2
                id="stage-title"
                className={`truncate font-display text-base font-semibold text-white ${hudFontClass}`}
              >
                {game.title}
              </h2>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span style={{ color: theme.accent }}>{game.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{game.players}</span>
                <span aria-hidden="true">·</span>
                <span>{game.difficulty}</span>
                {bestScore !== undefined && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-zinc-200">
                      Best {bestScore}
                      {unit}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(game.id)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition cursor-pointer ${
                isFavorite
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100'
              }`}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              title={isFavorite ? 'Remove favorite' : 'Favorite'}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100 cursor-pointer"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100 cursor-pointer"
              aria-label="Restart game"
              title="Restart"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100 cursor-pointer"
              aria-label={expanded ? 'Shrink view' : 'Expand view'}
              title={expanded ? 'Shrink' : 'Expand'}
            >
              {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white cursor-pointer"
              aria-label="Close game"
              title="Close (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Play Arena with Unique Pattern & Atmospheric Lighting */}
        <div
          className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:px-8 scrollbar-thin"
          style={{
            backgroundColor: theme.arenaBg,
            ...patternStyle,
          }}
        >
          {/* Ambient radial tone unique to each game */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at ${theme.glowPos}, ${theme.accent}1f, transparent 62%)`,
            }}
            aria-hidden="true"
          />

          {/* Subtle corner ornaments for arcade/terminal HUDs */}
          {(theme.hudStyle === 'arcade' || theme.hudStyle === 'terminal') && (
            <>
              <div
                className="pointer-events-none absolute top-4 left-4 h-4 w-4 border-t border-l opacity-45"
                style={{ borderColor: theme.accent }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute top-4 right-4 h-4 w-4 border-t border-r opacity-45"
                style={{ borderColor: theme.accent }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-4 left-4 h-4 w-4 border-b border-l opacity-45"
                style={{ borderColor: theme.accent }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-4 right-4 h-4 w-4 border-b border-r opacity-45"
                style={{ borderColor: theme.accent }}
                aria-hidden="true"
              />
            </>
          )}

          <div
            className={`relative z-10 mb-4 text-center text-xs ${
              theme.hudStyle === 'terminal' ? 'font-mono-num' : ''
            }`}
            style={{ color: 'rgba(226, 232, 240, 0.78)' }}
          >
            {status}
          </div>

          <div className="relative z-10 flex w-full justify-center">
            <GameRenderer
              key={`${game.id}-${restartSignal}`}
              game={game}
              onScore={handleScore}
              onFinish={handleFinish}
              onStatus={setStatus}
              restartSignal={restartSignal}
            />
          </div>

          {/* Result Overlay */}
          {finish && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-indigo-950/65 p-5 backdrop-blur-sm animate-fade-in">
              <div
                className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border-2 p-7 text-center shadow-2xl animate-pop"
                style={{
                  backgroundColor: theme.stageBg,
                  borderColor: theme.borderTint,
                }}
              >
                {finish.isNewBest && (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>New Personal Best</span>
                  </div>
                )}
                <h3 className="font-display text-2xl font-semibold text-white">{finish.title}</h3>
                {finish.subtitle && <p className="text-sm text-zinc-400">{finish.subtitle}</p>}
                {finish.score !== undefined && (
                  <div className="font-mono-num text-3xl font-semibold" style={{ color: theme.accent }}>
                    {finish.scoreLabel ?? `${finish.score}${unit}`}
                  </div>
                )}
                <div className="mt-2 flex w-full gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-zinc-950 transition hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onRandomGame}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm text-zinc-200 transition hover:bg-white/[0.1] cursor-pointer"
                    title="Next random game"
                  >
                    <Shuffle className="h-4 w-4" />
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls Footer */}
        <div
          className="flex items-center justify-between gap-4 border-t border-white/[0.07] px-5 py-2.5 text-xs text-zinc-400"
          style={{ backgroundColor: theme.headerBg }}
        >
          <span className="truncate">{game.help}</span>
          <span className="hidden sm:inline shrink-0 text-zinc-500">Press Esc to exit</span>
        </div>
      </div>
    </div>
  );
};
