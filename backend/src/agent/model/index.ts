import { ChatOpenAI } from "@langchain/openai";
import { makeMove } from "../tools";

export const model = new ChatOpenAI({
  configuration: {
    apiKey: process.env.LLM_API_KEY,
    baseURL: process.env.LLM_BASE_URL,
  },
  temperature: 0.7,
}).bindTools([makeMove]);
