import { ChatOpenAI } from "@langchain/openai";
import { makeMove } from "../tools";

export const model = new ChatOpenAI({
  configuration: {
    apiKey: 'asdasdasd',
    baseURL: "http://192.168.0.36:1234/v1",
  },
  temperature: 0.7,
}).bindTools([makeMove]);
