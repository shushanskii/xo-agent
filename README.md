# Tic-Tac-Toe Bot

A browser-based Tic-Tac-Toe game against an LLM agent. The player moves through the web interface; the agent runs on the server using LangGraph and responds via WebSocket in real time.

## Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, Redux Toolkit, redux-saga, styled-components |
| Backend | Node.js, Express, WebSocket (ws) |
| Agent | LangGraph, LangChain, OpenAI-compatible LLM |

## Installation

### Requirements

- Node.js 20+
- OpenAI-compatible LLM server (e.g. LM Studio)

### Steps

1. Clone the repository and install dependencies:

```bash
npm install
npm --workspace=backend install
npm --workspace=frontend install
```

2. Create a `.env` file in the project root from the example:

```bash
cp .env.example .env
```

3. Fill in `.env`:

```env
LLM_BASE_URL=http://your-llm-host:1234/v1
LLM_API_KEY=your-api-key

BACKEND_REST_URL=http://your-backend-host:3001
BACKEND_WS_URL=ws://your-backend-host:3002
```

## Running

Start the backend and frontend separately:

```bash
# Backend (REST :3001, WebSocket :3002)
npm --workspace=backend start

# Frontend (:3000)
npm --workspace=frontend run dev
```

Open in browser: `http://localhost:3000`

## Features

- **Create game** — the "Create Game" button creates a new game on the server and opens a WebSocket connection
- **Player move** — clicking a cell sends the move to the server (the player always plays as X)
- **Agent move** — after the player's move the server runs the LLM agent, which picks a cell via the `makeMove` tool
- **Real-time streaming** — while the agent is thinking, the client receives:
  - `reasoning` — model reasoning as it is generated
  - `agent` — graph router decisions (e.g. "apply move", "occupied position")
  - `usage` — total tokens used
- **Reset** — the "New Game" button closes the socket and resets state
