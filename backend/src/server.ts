import express from "express";
import { WebSocketServer } from "ws";
import crypto from "crypto";
import { graph } from "./agent";
import { Game, getGame, newGame, Player, saveGame } from "./game";


// ======================
// Express
// ======================

const app = express();
app.use(express.json());

// ======================
// WebSocket
// ======================

const wss = new WebSocketServer({ host: '0.0.0.0', port: 3002 });

const connections = new Map<string, any>();

function sendState(id: string, state: Game) {
  const ws = connections.get(id);
  if (!ws || ws.readyState !== 1) {
    return
  }

  ws.send(
    JSON.stringify({
      type: "state",
      payload: state,
    })
  );
}

wss.on("connection", (ws, req) => {
  const url = new URL(req.url!, "http://localhost");
  const id = url.searchParams.get("id");

  if (!id) {
    ws.close();
    return;
  }

  connections.set(id, ws);

  const state = getGame(id);
  if (state) {
    sendState(id, state);
  }

  ws.on("close", () => {
    connections.delete(id);
  });
});

// ======================
// REST API
// ======================

app.post("/game", (req, res) => {
  const id = crypto.randomUUID();
  const state: Game = newGame()

  saveGame(id, state);
  res.json({ id });
});

app.post("/game/:id/move", async (req, res) => {
  const { id } = req.params;
  const { position } = req.body;

  let state = getGame(id);
  if (!state) {
    return res.status(404).json({ error: "Game not found" });
  }

  if (position < 0 || position > 8) {
    return res.status(400).json({ error: "Invalid position" });
  }

  if (state.board[position] !== "") {
    return res.status(400).json({ error: "Cell occupied" });
  }

  const newBoard = [...state.board];
  newBoard[position] = state.currentPlayer;

  state = {
    ...state,
    board: newBoard,
    currentPlayer: Player.TAC,
  };

  saveGame(id, state);
  sendState(id, state);
  res.json({ ok: true });
  runAiMove(id);
});

const runAiMove = async (id: string) => {
  let state = getGame(id);
  if (!state) {
    return
  }

  try {
    console.log('asking ai....')
    const aiState = await graph.invoke(state);
    console.log('ai has answer!')
    state = {
      board: aiState.board,
      currentPlayer: Player.TIC,
      reasoning: aiState.reasoning,
      tokens: aiState.tokens
    };

    saveGame(id, state);
    sendState(id, state);

  } catch (e) {
    console.error("AI move failed:", e);
  }
}

// ======================
// Start server
// ======================

app.listen(3001, '0.0.0.0', () => {
  console.log("REST API: http://localhost:3001");
  console.log("WebSocket: ws://localhost:3002?id=...");
});
