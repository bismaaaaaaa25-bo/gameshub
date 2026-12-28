export type GameCategory =
  | 'arcade'
  | 'puzzle'
  | 'board'
  | 'reflex'
  | 'word'
  | 'math'
  | 'cards';

export type GameDifficulty = 'Easy' | 'Medium' | 'Hard';

export type PlayerMode = '1 Player' | '2 Players' | 'vs AI';

export type ScoreUnit = 'pts' | 'ms' | 'moves' | 'wins' | 's' | 'lvl' | 'wpm';

export type GameEngineId =
  | 'snake'
  | 'paddle'
  | 'flight'
  | 'reflex'
  | 'grid_puzzle'
  | 'board'
  | 'memory'
  | 'word'
  | 'math'
  | 'cards'
  | 'physics'
  | 'brain'
  | 'rhythm'
  | 'retro';

export type CoverMotif =
  | 'grid'
  | 'rings'
  | 'waves'
  | 'bars'
  | 'diagonal'
  | 'nodes'
  | 'diamonds'
  | 'orbit';

export interface GameConfig {
  variant: string;
  [key: string]: string | number | boolean | undefined;
}

export interface GameMeta {
  id: string;
  title: string;
  category: GameCategory;
  categoryLabel: string;
  description: string;
  help: string;
  players: PlayerMode;
  difficulty: GameDifficulty;
  accent: string;
  motif: CoverMotif;
  engine: GameEngineId;
  config: GameConfig;
  scoreUnit?: ScoreUnit;
  lowerIsBetter?: boolean;
  tags?: string[];
}

export interface GameEngineProps {
  game: GameMeta;
  onScore: (score: number, label?: string) => void;
  onFinish: (result: {
    title: string;
    subtitle?: string;
    score?: number;
    scoreLabel?: string;
    won?: boolean;
  }) => void;
  onStatus: (text: string) => void;
  onRestartReady?: (restartFn: () => void) => void;
  restartSignal: number;
}

export interface StoredArcadeState {
  totalPlays: number;
  highScores: Record<string, number>;
  playCounts: Record<string, number>;
  favorites: string[];
  recent: string[];
  muted: boolean;
}
