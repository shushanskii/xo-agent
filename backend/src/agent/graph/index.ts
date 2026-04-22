import { StateGraph, START, END } from "@langchain/langgraph";
import { TicTacToeState } from "../state";
import { askLLM, toolNode } from "../nodes";
import { shouldContinue, shouldStart } from "../edges";

export const graph = new StateGraph(TicTacToeState)
  .addNode("askLLM", askLLM)
  .addNode("toolNode", toolNode)
  .addConditionalEdges(START, shouldStart, ["askLLM", END])
  .addConditionalEdges("askLLM", shouldContinue, ["toolNode", "askLLM", END])
  .addEdge("toolNode", END)
  .compile();
