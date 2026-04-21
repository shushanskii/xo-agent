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

const sendMessage = (id: string, type: string, message: unknown) => {
  const ws = connections.get(id);
  if (!ws || ws.readyState !== 1) {
    return
  }

  ws.send(
    JSON.stringify({
      type,
      payload: message,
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
    sendMessage(id, "state", state);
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

  const newBoard = [...state.board];
  newBoard[position] = state.currentPlayer;

  state = {
    ...state,
    board: newBoard,
    currentPlayer: Player.TAC,
  };

  saveGame(id, state);
  sendMessage(id, "state", state);
  res.json({ ok: true });
  runAiMove(id);
});

const runAiMove = async (id: string) => {
  let state = getGame(id);
  if (!state) {
    return
  }

  try {
    for await (const [mode, chunk] of await graph.stream(
      { ...state },
      { streamMode: ["messages", "updates", "custom"] }
    )) {
      if (mode === "messages") {
        const [message, metadata] = chunk
        //@ts-ignore
        if (message.response_metadata.usage.total_tokens) {
          //@ts-ignore
          sendMessage(id, "usage", message.response_metadata.usage.total_tokens);
        }
        if (message.additional_kwargs.reasoning_content) {
          sendMessage(id, "reasoning", message.additional_kwargs.reasoning_content);
        }
      }

      if(mode === 'custom') {
        sendMessage(id, "agent", chunk.agent);
      }

      if (mode === "updates" && chunk.toolNode) {
        state = {
          // @ts-ignore
          board: chunk.toolNode.board,
          currentPlayer: Player.TIC,
          // @ts-ignore
          reasoning: chunk.toolNode.reasoning,
          // @ts-ignore
          tokens: chunk.toolNode.tokens
        };

        // @ts-ignore
        saveGame(id, state);
        sendMessage(id, "state", state);
      }
    }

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
