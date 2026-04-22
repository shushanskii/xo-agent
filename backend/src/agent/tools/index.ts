import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const makeMove = tool(({ board, position, player }) => {
  if (board[position] !== "") {
    throw new Error("Invalid move: cell is already occupied");
  }

  const newBoard = [...board];
  newBoard[position] = player;

  return newBoard
}, {
  name: "makeMove",
  description: "Tool to make a move",
  schema: z.object({
    board: z.array(z.string()).length(9).describe('Board'),
    position: z.number().describe("Position"),
    player: z.enum(["X", "O"]).describe('Player'),
  }),
});
