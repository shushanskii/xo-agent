import express from 'express';
import { graph } from "./agent";
import { createGame, getGame, saveGame } from "./game";

const port = 3001;
const app = express();

app.use(express.json());

app.post("/game", (req, res) => {
  const initialState = {
    board: Array(9).fill(""),
    currentPlayer: "X",
    messages: [],
    llmCalls: 0,
  };

  const id = createGame(initialState);

  res.json({ gameId: id, state: initialState });
});


app.post("/game/:id/move", async (req, res) => {
  const { id } = req.params;
  const { position } = req.body;

  const state = getGame(id);

  if (!state) {
    return res.status(404).json({ error: "Game not found" });
  }

  if (state.board[position] !== "") {
    return res.status(400).json({ error: "Invalid move" });
  }

  const newBoard = [...state.board];
  newBoard[position] = state.currentPlayer;

  let newState = {
    ...state,
    board: newBoard,
    currentPlayer: state.currentPlayer === "X" ? "O" : "X",
  };

  const isGameOver = !newBoard.includes("");

  if (!isGameOver) {
    newState = await graph.invoke(newState);

    // после ИИ снова переключаем игрока
    newState.currentPlayer =
      newState.currentPlayer === "X" ? "O" : "X";
  }

  saveGame(id, newState);

  res.json(newState.board);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening at http://0.0.0.0:${port}`);
});