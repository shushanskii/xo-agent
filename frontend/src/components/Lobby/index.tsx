import { useDispatch, useSelector } from 'react-redux'
import styled from 'styled-components'
import { gameCreate } from '../../store/actions'
import { selectGame } from '../../store/selectors'

const Button = styled.button`
  padding: 8px 16px;
  font-size: 14px;
  cursor: pointer;
`

export default function Lobby() {
  const dispatch = useDispatch()
  const { loading } = useSelector(selectGame)

  const handleClick = () => dispatch(gameCreate())

  return (
    <Button onClick={handleClick} disabled={loading}>
      {loading ? 'Creating...' : 'Create Game'}
    </Button>
  )
}
