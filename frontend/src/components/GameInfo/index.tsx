import { useSelector } from 'react-redux'
import { selectGame } from '../../store/selectors'

export default function GameInfo() {
  const { gameId, usage } = useSelector(selectGame)

  return (
    <>
      <p style={{ margin: '0 0 12px' }}>
        Game ID: <code>{gameId}</code>
      </p>
      <p style={{ margin: '0 0 12px' }}>
        Numbers of utilized tokens: <code>{usage}</code>
      </p>
    </>
  )
}
