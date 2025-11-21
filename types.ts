
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RoundData {
  coordinates: Coordinates;
  roundNumber: number;
  city?: string;
  country?: string;
  description?: string;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  avatarColor: string;
  isHost: boolean;
  currentGuess: Coordinates | null; // To show they guessed
  roundDistance?: number;
  ready: boolean;
  currentRound: number; // 1-based index of the round they are playing
}

export interface MultiplayerRoom {
  roomId: string;
  status: 'waiting' | 'playing' | 'finished';
  players: Player[];
  currentRoundIndex: number; // Kept for legacy/host tracking if needed, but players dictate own flow
  rounds: RoundData[];
  startTime: number; // timestamp to sync timers
}

export type MusicTheme = 'EARTH' | 'SPACE' | 'OCEAN';

export interface GameState {
  status: 'api-entry' | 'start' | 'lobby' | 'loading' | 'playing' | 'result' | 'summary';
  currentRound: number;
  totalScore: number;
  rounds: RoundData[];
  userGuesses: {
    round: number;
    guess: Coordinates | null;
    actual: Coordinates;
    distance: number;
    points: number;
    timedOut?: boolean;
  }[];
  googleMapsKey?: string;
  timeLeft: number;
  roundDuration: number;
  musicTheme: MusicTheme;
  // Multiplayer specific
  isMultiplayer: boolean;
  playerId?: string;
  roomId?: string;
  players: Player[];
}

export enum MapMode {
  GUESSING = 'GUESSING',
  RESULT = 'RESULT'
}
