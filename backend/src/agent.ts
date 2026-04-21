import { ChatOpenAI } from "@langchain/openai";
import { StateSchema, MessagesValue, ReducedValue, StateGraph, GraphNode, ConditionalEdgeRouter, START, END } from "@langchain/langgraph";
import { tool } from "@langchain/core/tools";
import { AIMessage, ToolMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const checkWinner = (board: string[]) => {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

const renderBoard = (board: string[]) => {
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


const shouldContinue: ConditionalEdgeRouter<typeof TicTacToeState, any> = (state, config) => {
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

const shouldStart: ConditionalEdgeRouter<typeof TicTacToeState, any> = (state, config) => {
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

export const graph = new StateGraph(TicTacToeState)
  .addNode("askLLM", askLLM)
  .addNode("toolNode", toolNode)
  .addConditionalEdges(START, shouldStart, ["askLLM", END])
  .addConditionalEdges("askLLM", shouldContinue, ["toolNode", "askLLM", END])
  .addEdge("toolNode", END)
  .compile();

