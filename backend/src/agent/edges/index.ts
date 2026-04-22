import { ConditionalEdgeRouter, END } from "@langchain/langgraph";
import { AIMessage } from "@langchain/core/messages";
import { TicTacToeState } from "../state";
import { checkWinner } from "../utils";

export const shouldContinue: ConditionalEdgeRouter<typeof TicTacToeState, any> = (state, config) => {
  const lastMessage = state.messages[state.messages.length - 1];

  // Check if it's an AIMessage before accessing tool_calls
  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    //@ts-ignore
    config.writer({ agent: "no last message" });
    return "askLLM";
  }

  const toolCall = lastMessage.tool_calls?.[0];
  const position = toolCall?.args.position

  if (position < 0 || position > 8) {
    //@ts-ignore
    config.writer({ agent: "wrong position" });
    return "askLLM";
  }

  if (state.board[position] !== "") {
    //@ts-ignore
    config.writer({ agent: "occupied position" });
    return "askLLM";
  }

  // If the LLM makes a tool call, then perform an action
  if (lastMessage.tool_calls?.length) {
    //@ts-ignore
    config.writer({ agent: "apply move" });
    return "toolNode";
  }

  return END;
};

export const shouldStart: ConditionalEdgeRouter<typeof TicTacToeState, any> = (state, config) => {
  const winner = checkWinner(state.board);

  if (winner) {
    //@ts-ignore
    config.writer({ agent: "there is a winner" });
    return END
  }

  if (!state.board.includes("")) {
    //@ts-ignore
    config.writer({ agent: "there is a draw" });
    return END
  }

  //@ts-ignore
  config.writer({ agent: "there is ongoing" });
  return "askLLM"
}
