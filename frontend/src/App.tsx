import { useSelector } from 'react-redux'
import { selectGame } from './store/selectors'
import Lobby from './components/Lobby'
import Game from './components/Game'

export default function App() {
  const { gameId, error } = useSelector(selectGame)

  return (
    <div style={{ fontFamily: 'monospace', padding: 24 }}>
      <h1 style={{ marginTop: 0 }}>Tic-Tac-Toe</h1>
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {!gameId ? <Lobby /> : <Game />}
    </div>
  )
}
