import { useDispatch, useSelector } from 'react-redux'
import { gameMove } from '../../store/actions'
import { selectGame } from '../../store/selectors'

export default function Board() {
  const dispatch = useDispatch()
  const { state, loading } = useSelector(selectGame)

  const board = (state?.board as (string | null)[]) ?? Array(9).fill(null)

  function handleCellClick(position: number) {
    dispatch(gameMove(position))
  }

  return (
    <div style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: 4, marginBottom: 16 }}>
        {board.map((cell, i) => (
          <button
            key={i}
            onClick={() => handleCellClick(i)}
            disabled={loading || !!cell}
            style={{ ...cellStyle, opacity: loading ? 0.6 : 1 }}
          >
            {cell ?? ''}
          </button>
        ))}
      </div>
    </div>
  )
}

const cellStyle: React.CSSProperties = {
  width: 80,
  height: 80,
  fontSize: 28,
  cursor: 'pointer',
}
