import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createGameRequest, resetGame } from '../store/gameSlice';

export function HomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { gameId, uiStatus } = useAppSelector((s) => s.game);

  useEffect(() => {
    dispatch(resetGame());
  }, [dispatch]);

  useEffect(() => {
    if (gameId && uiStatus !== 'creating') {
      navigate(`/game/${gameId}`);
    }
  }, [gameId, uiStatus, navigate]);

  const handleStart = useCallback(() => {
    dispatch(createGameRequest());
  }, [dispatch]);

  return (
    <div className="home">
      <h1 className="title">Крестики-нолики</h1>
      <p className="subtitle">Сыграйте против AI</p>
      <button
        className="btn-start"
        onClick={handleStart}
        disabled={uiStatus === 'creating'}
      >
        {uiStatus === 'creating' ? 'Создание игры…' : 'Начать игру'}
      </button>
    </div>
  );
}
