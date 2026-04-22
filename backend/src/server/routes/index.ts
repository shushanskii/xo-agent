import crypto from "crypto";
import { Game, getGame, newGame, saveGame, Player } from "../../game";
import { app } from "../app";
import { sendMessage } from "../websocket";
import { runAiMove } from "../ai";

app.post("/game", (req, res) => {
  const id = crypto.randomUUID();
  const state: Game = newGame();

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
