import type { StoredArcadeState } from '../types/game';

const STORAGE_KEY = 'vesper_arcade_state_v1';

const DEFAULT_STATE: StoredArcadeState = {
  totalPlays: 0,
  highScores: {},
  playCounts: {},
  favorites: [],
  recent: [],
  muted: false,
};

export function loadArcadeState(): StoredArcadeState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<StoredArcadeState>;
    return {
      totalPlays: typeof parsed.totalPlays === 'number' ? parsed.totalPlays : 0,
      highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
      playCounts: parsed.playCounts && typeof parsed.playCounts === 'object' ? parsed.playCounts : {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      recent: Array.isArray(parsed.recent) ? parsed.recent : [],
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function persist(state: StoredArcadeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function recordGamePlay(gameId: string): StoredArcadeState {
  const state = loadArcadeState();
  state.totalPlays += 1;
  state.playCounts[gameId] = (state.playCounts[gameId] || 0) + 1;
  state.recent = [gameId, ...state.recent.filter((id) => id !== gameId)].slice(0, 16);
  persist(state);
  return state;
}

export function recordHighScore(
  gameId: string,
  score: number,
  lowerIsBetter = false
): { state: StoredArcadeState; isNewBest: boolean } {
  const state = loadArcadeState();
  const prev = state.highScores[gameId];
  let isNewBest = false;

  if (prev === undefined) {
    state.highScores[gameId] = score;
    isNewBest = true;
  } else if (lowerIsBetter ? score < prev : score > prev) {
    state.highScores[gameId] = score;
    isNewBest = true;
  }

  if (isNewBest) {
    persist(state);
  }
  return { state, isNewBest };
}

export function toggleFavoriteGame(gameId: string): StoredArcadeState {
  const state = loadArcadeState();
  if (state.favorites.includes(gameId)) {
    state.favorites = state.favorites.filter((id) => id !== gameId);
  } else {
    state.favorites = [gameId, ...state.favorites];
  }
  persist(state);
  return state;
}

export function saveMuted(muted: boolean): void {
  const state = loadArcadeState();
  state.muted = muted;
  persist(state);
}
