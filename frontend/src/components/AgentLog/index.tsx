import { useSelector } from 'react-redux'
import styled from 'styled-components'
import { selectGame } from '../../store/selectors'

const AgentMessage = styled.p`
  margin-top: 16px;
`

const ReasoningBlock = styled.pre`
  margin-top: 16px;
  border-radius: 4px;
  overflow: auto;
  text-align: left;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 13px;
  line-height: 1.5;
`

export default function AgentLog() {
  const { agentMessage, reasoning } = useSelector(selectGame)

  return (
    <>
      {agentMessage && (
        <AgentMessage>Agent message: <code>{agentMessage}</code></AgentMessage>
      )}
      <ReasoningBlock>{String(reasoning ?? '')}</ReasoningBlock>
    </>
  )
}
