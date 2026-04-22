import { StateSchema, MessagesValue, ReducedValue } from "@langchain/langgraph";
import { z } from "zod";

export const Player = z.enum(["X", "O"]);

export const TicTacToeState = new StateSchema({
  board: new ReducedValue(
    z.array(z.string()).length(9).default(Array(9).fill("")),
    {
      reducer: (_, next) => next,
    }
  ),
  currentPlayer: new ReducedValue(
    Player.default("X"),
    {
      reducer: (_, next) => next,
    }
  ),
  gameStatus: new ReducedValue(
    z.enum(["ongoing", "win", "draw"]).default("ongoing"),
    { reducer: (_, next) => next }
  ),
  messages: MessagesValue,
  llmCalls: new ReducedValue(
    z.number().default(0),
    { reducer: (x, y) => x + y }
  ),
});
