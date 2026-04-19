import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export type GameStatus = 'idle' | 'creating' | 'playing' | 'ai_thinking' | 'game_over' | 'error';

interface GameState {
  gameId: string | null;
  board: string[];
  status: GameStatus;
  winner: string | null;
  error: string | null;
}

const initialState: GameState = {
  gameId: null,
  board: Array(9).fill(''),
  status: 'idle',
  winner: null,
  error: null,
};

const WIN_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
] as const;

export function checkWinner(board: string[]): string | null {
  for (const [a, b, c] of WIN_COMBOS) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
  }
  if (board.every((cell) => cell !== '')) return 'draw';
  return null;
}

export function getWinningCells(board: string[]): number[] {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) return [...combo];
  }
  return [];
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    createGameRequest(state) {
      state.status = 'creating';
      state.error = null;
    },
    makeMoveRequest(state, _action: PayloadAction<number>) {
      state.status = 'ai_thinking';
    },
    createGameSuccess(state, action: PayloadAction<{ gameId: string; board: string[] }>) {
      state.gameId = action.payload.gameId;
      state.board = action.payload.board;
      state.status = 'playing';
      state.winner = null;
      state.error = null;
    },
    createGameFailure(state, action: PayloadAction<string>) {
      state.status = 'error';
      state.error = action.payload;
    },
    makeMoveSuccess(state, action: PayloadAction<string[]>) {
      state.board = action.payload;
      const winner = checkWinner(action.payload);
      state.winner = winner;
      state.status = winner ? 'game_over' : 'playing';
    },
    makeMoveFailure(state, action: PayloadAction<string>) {
      state.status = 'error';
      state.error = action.payload;
    },
  },
});

export const {
  createGameRequest,
  makeMoveRequest,
  createGameSuccess,
  createGameFailure,
  makeMoveSuccess,
  makeMoveFailure,
} = gameSlice.actions;

export default gameSlice.reducer;
