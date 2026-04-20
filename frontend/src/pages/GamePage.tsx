import { useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Board } from '../components/Board';
import { StatusBar } from '../components/StatusBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { connectWs, disconnectWs, makeMoveRequest, getWinningCells } from '../store/gameSlice';

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { board, uiStatus, winner, error } = useAppSelector((s) => s.game);

  useEffect(() => {
    if (!id) { navigate('/'); return; }
    dispatch(connectWs(id));
    return () => { dispatch(disconnectWs()); };
  }, [id, dispatch, navigate]);

  const handleCellClick = useCallback(
    (index: number) => { dispatch(makeMoveRequest(index)); },
    [dispatch],
  );

  const winningCells = getWinningCells(board);

  return (
    <div className="app">
      <h1 className="title">Крестики-нолики</h1>

      <StatusBar status={uiStatus} winner={winner} error={error} />

      <Board
        board={board}
        onCellClick={handleCellClick}
        disabled={uiStatus !== 'playing'}
        winningCells={winningCells}
      />

      {uiStatus === 'game_over' && (
        <button className="btn-new-game" onClick={() => navigate('/')}>
          Новая игра
        </button>
      )}
    </div>
  );
}
