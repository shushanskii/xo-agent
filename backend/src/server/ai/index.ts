import { graph } from "../../agent";
import { getGame, saveGame, Player } from "../../game";
import { sendMessage } from "../websocket";

export const runAiMove = async (id: string) => {
  let state = getGame(id);
  if (!state) {
    return;
  }

  try {
    for await (const [mode, chunk] of await graph.stream(
      { ...state },
      { streamMode: ["messages", "updates", "custom"] }
    )) {
      if (mode === "messages") {
        const [message, metadata] = chunk;
        //@ts-ignore
        if (message.response_metadata.usage.total_tokens) {
          //@ts-ignore
          sendMessage(id, "usage", message.response_metadata.usage.total_tokens);
        }
        if (message.additional_kwargs.reasoning_content) {
          sendMessage(id, "reasoning", message.additional_kwargs.reasoning_content);
        }
      }

      if (mode === "custom") {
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
          tokens: chunk.toolNode.tokens,
        };

        // @ts-ignore
        saveGame(id, state);
        sendMessage(id, "state", state);
      }
    }
  } catch (e) {
    console.error("AI move failed:", e);
  }
};
