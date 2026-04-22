import { useDispatch } from 'react-redux'
import { gameReset } from '../../store/actions'
import GameInfo from '../GameInfo'
import Board from '../Board'
import AgentLog from '../AgentLog'

export default function Game() {
  const dispatch = useDispatch()

  function handleClick() {
    dispatch(gameReset())
  }

  return (
    <>
      <GameInfo />
      <Board />
      <button onClick={handleClick} style={btnStyle}>New Game</button>
      <AgentLog />
    </>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '8px 16px',
  fontSize: 14,
  cursor: 'pointer',
}
