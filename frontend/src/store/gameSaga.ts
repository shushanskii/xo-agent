import { call, put, select, takeLatest } from 'redux-saga/effects';
import { createGameApi, makeMoveApi } from '../api/gameApi';
import {
  createGameRequest,
  createGameSuccess,
  createGameFailure,
  makeMoveRequest,
  makeMoveSuccess,
  makeMoveFailure,
} from './gameSlice';
import type { RootState } from './index';

function* createGameSaga() {
  try {
    const response: Awaited<ReturnType<typeof createGameApi>> = yield call(createGameApi);
    yield put(createGameSuccess({ gameId: response.gameId, board: response.state.board }));
  } catch (error) {
    yield put(createGameFailure(error instanceof Error ? error.message : 'Unknown error'));
  }
}

function* makeMoveSaga(action: ReturnType<typeof makeMoveRequest>) {
  try {
    const gameId: string = yield select((state: RootState) => state.game.gameId);
    const board: string[] = yield call(makeMoveApi, gameId, action.payload);
    yield put(makeMoveSuccess(board));
  } catch (error) {
    yield put(makeMoveFailure(error instanceof Error ? error.message : 'Unknown error'));
  }
}

export function* rootSaga() {
  yield takeLatest(createGameRequest.type, createGameSaga);
  yield takeLatest(makeMoveRequest.type, makeMoveSaga);
}
