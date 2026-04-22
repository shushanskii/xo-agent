import { useDispatch } from 'react-redux'
import styled from 'styled-components'
import { gameReset } from '../../store/actions'
import GameInfo from '../GameInfo'
import Board from '../Board'
import AgentLog from '../AgentLog'

const Button = styled.button`
  padding: 8px 16px;
  font-size: 14px;
  cursor: pointer;
`

export default function Game() {
  const dispatch = useDispatch()

  const handleClick = () => dispatch(gameReset())

  return (
    <>
      <GameInfo />
      <Board />
      <Button onClick={handleClick}>New Game</Button>
      <AgentLog />
    </>
  )
}
