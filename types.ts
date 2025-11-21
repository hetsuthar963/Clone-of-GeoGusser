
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

export interface GameState {
  status: 'api-entry' | 'start' | 'loading' | 'playing' | 'result' | 'summary';
  currentRound: number;
  totalScore: number;
  rounds: RoundData[];
  userGuesses: {
    round: number;
    guess: Coordinates;
    actual: Coordinates;
    distance: number;
    points: number;
  }[];
  googleMapsKey?: string;
}

export enum MapMode {
  GUESSING = 'GUESSING',
  RESULT = 'RESULT'
}
