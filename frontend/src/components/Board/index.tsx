import { useDispatch, useSelector } from 'react-redux'
import styled from 'styled-components'
import { gameMove } from '../../store/actions'
import { selectGame } from '../../store/selectors'

const BoardWrapper = styled.div`
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 80px);
  gap: 4px;
  margin-bottom: 16px;
`

const Cell = styled.button<{ $dimmed: boolean }>`
  width: 80px;
  height: 80px;
  font-size: 28px;
  cursor: pointer;
  opacity: ${({ $dimmed }) => $dimmed ? 0.6 : 1};
`

export default function Board() {
  const dispatch = useDispatch()
  const { state, loading } = useSelector(selectGame)

  const board = (state?.board as (string | null)[]) ?? Array(9).fill(null)

  const handleCellClick = (position: number) => dispatch(gameMove(position))

  return (
    <BoardWrapper>
      <Grid>
        {board.map((cell, i) => (
          <Cell
            key={i}
            onClick={() => handleCellClick(i)}
            disabled={loading || !!cell}
            $dimmed={loading}
          >
            {cell ?? ''}
          </Cell>
        ))}
      </Grid>
    </BoardWrapper>
  )
}
