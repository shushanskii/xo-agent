import { all } from 'redux-saga/effects'
import { gameSaga } from './gameSaga'

export function* rootSaga() {
  yield all([
    gameSaga(),
  ])
}
