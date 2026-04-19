import { Cell } from './Cell';

interface BoardProps {
  board: string[];
  onCellClick: (index: number) => void;
  disabled: boolean;
  winningCells: number[];
}

export function Board({ board, onCellClick, disabled, winningCells }: BoardProps) {
  return (
    <div className="board">
      {board.map((value, index) => (
        <Cell
          key={index}
          value={value}
          index={index}
          onClick={onCellClick}
          disabled={disabled}
          winning={winningCells.includes(index)}
        />
      ))}
    </div>
  );
}
