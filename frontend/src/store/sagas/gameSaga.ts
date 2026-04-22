import { takeLatest, takeEvery } from 'redux-saga/effects'
import { Game } from '../actions'

function* createGameSaga() {
  // TODO: move createGame logic from App.tsx here
}

function* makeMoveSaga() {
  // TODO: move makeMove logic from App.tsx here
}

function* resetGameSaga() {
  // TODO: move newGame logic from App.tsx here
}

export function* gameSaga() {
  yield takeLatest(Game.CREATE, createGameSaga)
  yield takeEvery(Game.MOVE, makeMoveSaga)
  yield takeLatest(Game.RESET, resetGameSaga)
}
