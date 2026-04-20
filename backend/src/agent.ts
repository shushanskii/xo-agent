import { ChatOpenAI } from "@langchain/openai";
import { StateSchema, MessagesValue, ReducedValue, StateGraph, GraphNode, ConditionalEdgeRouter, START, END } from "@langchain/langgraph";
import { tool } from "@langchain/core/tools";
import { AIMessage, ToolMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";

function renderBoard(board: string[]) {
  const cells = board.map((v, i) => (v === "" ? i.toString() : v));

  return `
 ${cells[0]} | ${cells[1]} | ${cells[2]}
---+---+---
 ${cells[3]} | ${cells[4]} | ${cells[5]}
---+---+---
 ${cells[6]} | ${cells[7]} | ${cells[8]}
`.trim();
}

const makeMove = tool(({ board, position, player }) => {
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

const model = new ChatOpenAI({
  configuration: {
    apiKey: 'asdasdasd',
    baseURL: "http://192.168.0.36:1234/v1",
  },
  temperature: 0.7,
}).bindTools([makeMove]);

const Player = z.enum(["X", "O"]);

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
  reasoning: new ReducedValue(z.string(), {
    reducer: (_, next) => next,
  }),
  tokens: new ReducedValue(z.number(), {
    reducer: (current, next) => current + next,
  }),
  messages: MessagesValue,
  llmCalls: new ReducedValue(
    z.number().default(0),
    { reducer: (x, y) => x + y }
  ),
});

const askLLM: GraphNode<typeof TicTacToeState> = async (state) => {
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
const toolNode: GraphNode<typeof TicTacToeState> = async (state) => {
  const lastMessage = state.messages[state.messages.length - 1];

  // @ts-ignore
  const toolCall = lastMessage.tool_calls?.[0];

  if (!toolCall) {
    throw new Error("No tool call from LLM");
  }

  const result = await makeMove.invoke({
    position: toolCall.args.position,
    board: state.board,
    player: state.currentPlayer,
  });

  return {
    board: result,
    reasoning: lastMessage.additional_kwargs.reasoning_content,
    // @ts-ignore
    tokens: lastMessage.response_metadata.tokenUsage.totalTokens
  };
};


const shouldContinue: ConditionalEdgeRouter<typeof TicTacToeState, any> = (state) => {
  const lastMessage = state.messages[state.messages.length - 1];

  // Check if it's an AIMessage before accessing tool_calls
  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return END;
  }

  // If the LLM makes a tool call, then perform an action
  if (lastMessage.tool_calls?.length) {
    return "toolNode";
  }

  // Otherwise, we stop (reply to the user)
  return END;
};

export const graph = new StateGraph(TicTacToeState)
  .addNode("askLLM", askLLM)
  .addNode("toolNode", toolNode)
  .addEdge(START, "askLLM")
  .addConditionalEdges("askLLM", shouldContinue, ["toolNode", END])
  .addEdge("toolNode", END)
  .compile();

