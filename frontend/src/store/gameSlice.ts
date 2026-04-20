import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

interface GameState {
  gameId: string | null
  state: Record<string, unknown> | null
  reasoning?: string
  tokens?: number
  loading: boolean
  error: string | null
}

const initialState: GameState = {
  gameId: null,
  state: null,
  loading: false,
  error: null,
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setGameId(state, action: PayloadAction<string>) {
      state.gameId = action.payload
    },
    setGameState(state, action: PayloadAction<Record<string, unknown>>) {
      state.state = action.payload
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    reset() {
      return initialState
    },
  },
})

export const { setGameId, setGameState, setLoading, setError, reset } = gameSlice.actions
export default gameSlice.reducer
