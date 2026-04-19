interface CellProps {
  value: string;
  index: number;
  onClick: (index: number) => void;
  disabled: boolean;
  winning: boolean;
}

export function Cell({ value, index, onClick, disabled, winning }: CellProps) {
  return (
    <button
      className={['cell', value ? value.toLowerCase() : '', winning ? 'winning' : ''].join(' ')}
      onClick={() => onClick(index)}
      disabled={disabled || value !== ''}
      aria-label={`Cell ${index + 1}${value ? `, ${value}` : ''}`}
    >
      {value}
    </button>
  );
}
