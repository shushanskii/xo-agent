import { call, put, take, race, select, takeLatest, takeEvery } from 'redux-saga/effects'
import { eventChannel } from 'redux-saga'
import type { EventChannel } from 'redux-saga'
import { Game } from '../actions'
import type { GameMoveAction } from '../actions'
import {
  setGameId, setGameState, setReasoning, setUsage, setAgentMessage,
  setLoading, setError, reset, resetReasoning,
} from '../gameSlice'

function createWsChannel(gameId: string): EventChannel<{ type: string; payload: unknown }> {
  return eventChannel((emit) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?id=${gameId}`)
    ws.onmessage = (event) => emit(JSON.parse(event.data))
    ws.onerror = () => emit({ type: 'error', payload: 'WebSocket error' })
    return () => ws.close()
  })
}

function* watchWsChannel(channel: EventChannel<{ type: string; payload: unknown }>) {
  while (true) {
    const { type, payload }: { type: string; payload: unknown } = yield take(channel)
    switch (type) {
      case 'state':    yield put(setGameState(payload as Record<string, unknown>)); break
      case 'reasoning': yield put(setReasoning(payload as string)); break
      case 'usage':    yield put(setUsage(payload as number)); break
      case 'agent':    yield put(setAgentMessage(payload as string)); break
      case 'error':    yield put(setError(payload as string)); break
    }
  }
}

function* createGameSaga() {
  yield put(setLoading(true))
  yield put(setError(null))
  try {
    const res: Response = yield call(fetch, '/game', { method: 'POST' })
    const data: { id: string; state: Record<string, unknown> } = yield call([res, 'json'])

    yield put(setGameId(data.id))
    yield put(setGameState(data.state))

    const channel: EventChannel<{ type: string; payload: unknown }> = yield call(createWsChannel, data.id)

    yield put(setLoading(false))

    yield race({
      ws: call(watchWsChannel, channel),
      cancel: take(Game.RESET),
    })

    channel.close()
  } catch (e) {
    yield put(setError(String(e)))
    yield put(setLoading(false))
  }
}

function* makeMoveSaga(action: GameMoveAction) {
  const gameId: string | null = yield select((s: any) => s.game.gameId)
  if (!gameId) return

  yield put(setLoading(true))
  yield put(setError(null))
  yield put(resetReasoning())

  try {
    yield call(fetch, `/game/${gameId}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ position: action.payload.position }),
    })
  } catch (e) {
    yield put(setError(String(e)))
  } finally {
    yield put(setLoading(false))
  }
}

function* resetGameSaga() {
  yield put(reset())
}

export function* gameSaga() {
  yield takeLatest(Game.CREATE, createGameSaga)
  yield takeEvery(Game.MOVE, makeMoveSaga)
  yield takeLatest(Game.RESET, resetGameSaga)
}
