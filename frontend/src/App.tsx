import { useCallback } from 'react';
import { Board } from './components/Board';
import { StatusBar } from './components/StatusBar';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { createGameRequest, makeMoveRequest, getWinningCells } from './store/gameSlice';
import './App.css';

function App() {
  const dispatch = useAppDispatch();
  const { board, status, winner, error } = useAppSelector((s) => s.game);

  const winningCells = getWinningCells(board);
  const isBoardDisabled = status !== 'playing';

  const handleCellClick = useCallback(
    (index: number) => {
      dispatch(makeMoveRequest(index));
    },
    [dispatch],
  );

  const handleNewGame = useCallback(() => {
    dispatch(createGameRequest());
  }, [dispatch]);

  return (
    <div className="app">
      <h1 className="title">Крестики-нолики</h1>

      <StatusBar status={status} winner={winner} error={error} />

      <Board
        board={board}
        onCellClick={handleCellClick}
        disabled={isBoardDisabled}
        winningCells={winningCells}
      />

      <button className="btn-new-game" onClick={handleNewGame} disabled={status === 'creating'}>
        {status === 'creating' ? 'Создание…' : 'Новая игра'}
      </button>
    </div>
  );
}

export default App;
