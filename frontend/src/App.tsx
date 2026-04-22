import { useSelector } from 'react-redux'
import styled from 'styled-components'
import { selectGame } from './store/selectors'
import Lobby from './components/Lobby'
import Game from './components/Game'

const Wrapper = styled.div`
  font-family: monospace;
  padding: 24px;
`

const Title = styled.h1`
  margin-top: 0;
`

const ErrorMessage = styled.p`
  color: red;
`

export default function App() {
  const { gameId, error } = useSelector(selectGame)

  return (
    <Wrapper>
      <Title>Tic-Tac-Toe</Title>
      {error && <ErrorMessage>Error: {error}</ErrorMessage>}
      {!gameId ? <Lobby /> : <Game />}
    </Wrapper>
  )
}
