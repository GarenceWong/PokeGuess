export interface PokemonSprites {
  front_default: string | null;
  other?: {
    'official-artwork'?: {
      front_default: string | null;
    };
  };
}

export interface PokemonType {
  type: { name: string };
}

export interface Pokemon {
  id: number;
  name: string;
  sprites: PokemonSprites;
  types: PokemonType[];
}

export interface HistoryEntry {
  name: string;
  sprite: string | null;
  wasCorrect: boolean;
}

export interface SessionResult {
  score: number;
  correct: number;
  bestStreak: number;
  accuracy: number;
}

export type Screen = 'splash' | 'game' | 'gameover';

export interface GameState {
  round: number;
  score: number;
  correct: number;
  streak: number;
  bestStreak: number;
  answered: boolean;
  current: Pokemon | null;
  choices: Pokemon[];
  usedIds: Set<number>;
  history: HistoryEntry[];
  loading: boolean;
  error: boolean;
  flashActive: boolean;
  scorePop: boolean;
  streakToast: string;
  resultBanner: { text: string; type: 'correct' | 'wrong' | null };
  nameReveal: string;
  showNext: boolean;
  answeredWith: string;
}
