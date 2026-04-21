import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

interface GameState {
  gameId: string | null
  state: Record<string, unknown> | null
  reasoning: string
  usage: number
  agentMessage: string
  loading: boolean
  error: string | null
}

const initialState: GameState = {
  gameId: null,
  state: null,
  reasoning: '',
  agentMessage: '',
  usage: 0,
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
    setReasoning: (state, action: PayloadAction<string>) => {
      state.reasoning += action.payload
    },
    resetReasoning: (state) => {
      state.reasoning = ''
    },
    setUsage: (state, action: PayloadAction<number>) => {
      state.usage += action.payload
    },
    setAgentMessage: (state, action: PayloadAction<string>) => {
      state.agentMessage = action.payload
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

export const { setGameId, setGameState, setReasoning, resetReasoning, setUsage, setAgentMessage, setLoading, setError, reset } = gameSlice.actions
export default gameSlice.reducer
