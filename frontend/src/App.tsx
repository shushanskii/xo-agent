import { useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from './store'
import { setGameId, setGameState, setReasoning, setLoading, setError, reset, resetReasoning, setUsage, setAgentMessage } from './store/gameSlice'

const WS_URL = 'ws://192.168.0.103:3002'

export default function App() {
  const dispatch = useDispatch()
  const { gameId, state, reasoning, usage, agentMessage, loading, error } = useSelector((s: RootState) => s.game)
  const ws = useRef<WebSocket | null>(null)

  async function createGame() {
    dispatch(setLoading(true))
    dispatch(setError(null))

    try {
      const res = await fetch('/game', { method: 'POST' })
      const data = await res.json()

      dispatch(setGameId(data.id))
      dispatch(setGameState(data.state))

      ws.current = new WebSocket(`${WS_URL}?id=${data.id}`)
      ws.current.onmessage = (event) => {
        const { type, payload } = JSON.parse(event.data)

        switch (type) {
          case 'state':
            dispatch(setGameState(payload))
            break;
          case 'reasoning':
            dispatch(setReasoning(payload))
            break;
          case 'usage':
            dispatch(setUsage(payload))
            break;
          case 'agent':
            dispatch(setAgentMessage(payload))
            break;
        }
      }
      ws.current.onerror = () => dispatch(setError('WebSocket error'))
    } catch (e) {
      dispatch(setError(String(e)))
    } finally {
      dispatch(setLoading(false))
    }

  }

  async function makeMove(position: number) {
    if (!gameId) return
    dispatch(setLoading(true))
    dispatch(setError(null))
    dispatch(resetReasoning())
    try {
      await fetch(`/game/${gameId}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position }),
      })
    } catch (e) {
      dispatch(setError(String(e)))
    } finally {
      dispatch(setLoading(false))
    }
  }

  function newGame() {
    ws.current?.close()
    ws.current = null
    dispatch(reset())
  }

  const board = (state?.board as (string | null)[]) ?? Array(9).fill(null)

  return (
    <div style={{ fontFamily: 'monospace', padding: 24 }}>
      <h1 style={{ marginTop: 0 }}>Tic-Tac-Toe</h1>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {!gameId ? (
        <button onClick={createGame} disabled={loading} style={btnStyle}>
          {loading ? 'Creating...' : 'Create Game'}
        </button>
      ) : (
        <>
          <p style={{ margin: '0 0 12px' }}>
            Game ID: <code>{gameId}</code>
          </p>
          <p style={{ margin: '0 0 12px' }}>
            Numbers of utilized tokens: <code>{usage}</code>
          </p>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: 4, marginBottom: 16 }}>
              {board.map((cell, i) => (
                <button
                  key={i}
                  onClick={() => makeMove(i)}
                  disabled={loading || !!cell}
                  style={{ ...cellStyle, opacity: loading ? 0.6 : 1 }}
                >
                  {cell ?? ''}
                </button>
              ))}
            </div>
          </div>

          <button onClick={newGame} style={btnStyle}>New Game</button>

          {agentMessage && (
            <p style={{ marginTop: 16 }}>
              Agent message: <code>{agentMessage}</code>
            </p>
          )}
          <pre style={{ marginTop: 16, borderRadius: 4, overflow: 'auto', width: 'auto', height: 'auto', textAlign: 'left', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 13, lineHeight: 1.5 }}>
            {String(reasoning ?? '')}
          </pre>
        </>
      )}
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '8px 16px',
  fontSize: 14,
  cursor: 'pointer',
}

const cellStyle: React.CSSProperties = {
  width: 80,
  height: 80,
  fontSize: 28,
  cursor: 'pointer',
}
