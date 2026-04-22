import { useSelector } from 'react-redux'
import { selectGame } from '../../store/selectors'

export default function AgentLog() {
  const { agentMessage, reasoning } = useSelector(selectGame)

  return (
    <>
      {agentMessage && (
        <p style={{ marginTop: 16 }}>
          Agent message: <code>{agentMessage}</code>
        </p>
      )}
      <pre style={{ marginTop: 16, borderRadius: 4, overflow: 'auto', width: 'auto', height: 'auto', textAlign: 'left', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 13, lineHeight: 1.5 }}>
        {String(reasoning ?? '')}
      </pre>
    </>
  )
}
