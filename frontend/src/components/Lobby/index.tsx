import { useDispatch, useSelector } from 'react-redux'
import { gameCreate } from '../../store/actions'
import { selectGame } from '../../store/selectors'

export default function Lobby() {
  const dispatch = useDispatch()
  const { loading } = useSelector(selectGame)

  function handleClick() {
    dispatch(gameCreate())
  }

  return (
    <button onClick={handleClick} disabled={loading} style={btnStyle}>
      {loading ? 'Creating...' : 'Create Game'}
    </button>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '8px 16px',
  fontSize: 14,
  cursor: 'pointer',
}
