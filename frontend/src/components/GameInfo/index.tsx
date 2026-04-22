import { useSelector } from 'react-redux'
import styled from 'styled-components'
import { selectGame } from '../../store/selectors'

const InfoLine = styled.p`
  margin: 0 0 12px;
`

export default function GameInfo() {
  const { gameId, usage } = useSelector(selectGame)

  return (
    <>
      <InfoLine>Game ID: <code>{gameId}</code></InfoLine>
      <InfoLine>Numbers of utilized tokens: <code>{usage}</code></InfoLine>
    </>
  )
}
