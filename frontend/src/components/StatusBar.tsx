import type { GameStatus } from '../store/gameSlice';

interface StatusBarProps {
  status: GameStatus;
  winner: string | null;
  error: string | null;
}

const MESSAGES: Record<GameStatus, string> = {
  idle: 'Нажмите «Новая игра», чтобы начать',
  creating: 'Создание игры…',
  playing: 'Ваш ход — вы играете за X',
  ai_thinking: 'AI думает…',
  game_over: '',
  error: '',
};

export function StatusBar({ status, winner, error }: StatusBarProps) {
  let text = MESSAGES[status];

  if (status === 'game_over') {
    if (winner === 'draw') text = 'Ничья!';
    else if (winner === 'X') text = 'Вы победили! 🎉';
    else text = 'AI победил!';
  }

  if (status === 'error') text = error ?? 'Произошла ошибка';

  return <p className={`status status--${status}`}>{text}</p>;
}
