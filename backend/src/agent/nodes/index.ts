import { GraphNode } from "@langchain/langgraph";
import { SystemMessage } from "@langchain/core/messages";
import { TicTacToeState } from "../state";
import { model } from "../model";
import { makeMove } from "../tools";
import { checkWinner, renderBoard } from "../utils";

export const askLLM: GraphNode<typeof TicTacToeState> = async (state) => {
  const response = await model.invoke([
    new SystemMessage("You are a tic-tac-toe player. Always make a valid move."),
    {
      role: "user",
      content: `
        Board: ${renderBoard(state.board)}
        You are: ${state.currentPlayer}
        Call the tool to make your move.
            `,
    },
  ]);

  return {
    messages: [response],
    llmCalls: 1,
  };
};

// @ts-ignore
export const toolNode: GraphNode<typeof TicTacToeState> = async (state) => {
  const lastMessage = state.messages[state.messages.length - 1];
  // @ts-ignore
  const toolCall = lastMessage.tool_calls?.[0];

  const result = await makeMove.invoke({
    position: toolCall.args.position,
    board: state.board,
    player: state.currentPlayer,
  });

  let gameStatus = "ongoing";
  const winner = checkWinner(state.board);

  if (winner) {
    gameStatus = "win"
  }

  if (!result.includes("")) {
    return { gameStatus: "draw" };
  }

  return {
    board: result,
    gameStatus,
  };
};
