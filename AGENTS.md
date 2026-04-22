# Architecture

The backend is split into three top-level modules: `agent`, `server`, and `game`. Each is a directory under `backend/src/` with its own layered structure and a public `index.ts`.

Entry point: `backend/src/index.ts` → bootstraps the server.

---

# Agent

The agent is a LangGraph state machine located in `backend/src/agent/`. It controls the AI player in a Tic-Tac-Toe game.

## Directory structure

```
backend/src/agent/
  utils/      Pure helper functions (no LangChain dependencies)
  tools/      LangChain tool definitions
  model/      LLM model instance and tool bindings
  state/      StateSchema — the shared graph state
  nodes/      Graph node implementations
  edges/      Conditional edge routers
  graph/      Graph assembly and compilation
  index.ts    Public API — exports graph and TicTacToeState
```

Each directory has a single `index.ts`. Add files inside a directory only when a module grows large enough to split; keep the public surface in `index.ts`.

## Layer rules

### `utils/`

Pure functions with no side effects and no LangChain imports.

- Game logic, board rendering, win detection go here.
- Every function must be importable without constructing a model or graph.
- Add a new file here when a utility group is conceptually distinct (e.g. `scoring.ts`, `board.ts`).

### `tools/`

LangChain `tool()` definitions only.

- Each tool validates its own input with a Zod schema.
- Tools must not import from `model/`, `nodes/`, `edges/`, or `graph/`.
- When adding a tool: define it here, then register it in `model/index.ts` via `.bindTools([...])`.

### `model/`

Single LLM instance shared by all nodes.

- One model per file. Do not instantiate models anywhere else.
- Tool list is the single source of truth for what the model can call.
- Adding a new tool requires updating `bindTools` here; no other file changes.

### `state/`

The `StateSchema` definition and its Zod types.

- All graph state fields live here.
- Use `ReducedValue` with an explicit `reducer` for every field — avoid implicit merge semantics.
- When adding a field: add it to `TicTacToeState`, update the relevant node to return it, and update `server/ai` if the field must be sent to the client.

### `nodes/`

Graph node functions — `async (state) => Partial<state>`.

- A node reads from `state` and returns only the fields it modifies.
- Nodes may import from `utils/`, `tools/`, `model/`, and `state/`. They must not import from `edges/` or `graph/`.
- One logical responsibility per node (LLM call, tool execution, post-processing, etc.).
- New node checklist:
  1. Implement as `GraphNode<typeof TicTacToeState>` in `nodes/index.ts`.
  2. Export from `nodes/index.ts`.
  3. Register in `graph/index.ts` with `.addNode(name, fn)`.
  4. Wire edges in `graph/index.ts`.

### `edges/`

Conditional routing functions — `(state, config) => string | END`.

- Edges only read state; they never mutate it.
- Use `config.writer(...)` to stream routing decisions to the client via the `custom` stream mode.
- Edges may import from `utils/` and `state/`. They must not import from `nodes/`, `model/`, or `tools/`.
- New edge checklist:
  1. Implement as `ConditionalEdgeRouter<typeof TicTacToeState, any>` in `edges/index.ts`.
  2. Export from `edges/index.ts`.
  3. Register in `graph/index.ts` with `.addConditionalEdges(source, router, [targets])`.

### `graph/`

Wires all nodes and edges into a compiled graph. No logic here.

- The only code in this file is `new StateGraph(...)` with `.addNode`, `.addEdge`, `.addConditionalEdges`, and `.compile()`.
- Never put business logic in `graph/index.ts`.

### `index.ts`

Public API consumed by `server/ai`.

- Export only what consumers need: currently `graph` and `TicTacToeState`.
- Do not expose internal modules (nodes, edges, model) from here.

## Import dependency graph

```
utils  ←  tools  ←  model  ←  nodes  ←  graph
                              edges  ←  graph
state  ←  nodes, edges, graph
```

- Arrows point in the direction of the import.
- Circular imports are forbidden.
- Only `server/ai` imports from `agent/index.ts`.

## Streaming to the client

`server/ai` consumes three stream modes from `graph.stream(...)`:

| Mode | What it carries | WS message type |
|------|----------------|-----------------|
| `messages` | Token usage, reasoning content | `usage`, `reasoning` |
| `custom` | Edge routing decisions via `config.writer(...)` | `agent` |
| `updates` | Node output (e.g. `toolNode` result) | `state` |

When a new node needs to send data to the client in real time, use `config.writer(...)` inside the node and handle the `custom` message in `server/ai`.

## Adding a new game action (end-to-end example)

1. Add any helper logic to `agent/utils/`.
2. Define a new LangChain tool in `tools/index.ts` and register it in `model/index.ts`.
3. Add state fields in `state/index.ts` if the action produces new persistent data.
4. Implement the node in `nodes/index.ts`.
5. Add routing logic in `edges/index.ts` if the action requires conditional branching.
6. Register the node and edges in `graph/index.ts`.
7. Update `agent/index.ts` if new exports are needed by `server/ai`.
8. Run `npx tsc --noEmit` from `backend/` to verify there are no type errors.

---

# Server

The HTTP and WebSocket server is located in `backend/src/server/`. It bridges the client and the agent.

## Directory structure

```
backend/src/server/
  app/        Express application instance and middleware
  websocket/  WebSocket server, connection registry, sendMessage
  ai/         AI move runner — streams graph output to the client
  routes/     REST API route handlers
  index.ts    Bootstraps websocket and starts HTTP listener
```

## Layer rules

### `app/`

Single Express `app` instance with middleware applied.

- Create the app here, nowhere else.
- Only add middleware that applies globally (e.g. `express.json()`). Route-specific middleware goes in `routes/`.

### `websocket/`

WebSocket server and the connection registry.

- `sendMessage(id, type, payload)` is the only way to push data to the client — use it everywhere, never access `wss` directly outside this module.
- `setupWebSocket()` must be called once in `server/index.ts` before `app.listen`.
- `connections` is private. Never export the map itself.
- When adding a new WS message type, define its shape here as a comment or type alongside `sendMessage`.

### `ai/`

Runs the agent graph for a given game and streams results to the client.

- `runAiMove(id)` is the only export. It is fire-and-forget — routes call it after responding to the HTTP request.
- Handles all three stream modes (`messages`, `updates`, `custom`). When the agent gains a new stream mode or message type, update only this file.
- Imports: `agent/index.ts`, `game/index.ts`, `server/websocket`. Must not import from `routes/` or `app/`.

### `routes/`

Express route definitions. No business logic — delegate to `ai/` and `game/store`.

- All routes are registered on the `app` instance imported from `app/`.
- Importing `routes/index.ts` is a side effect — it registers routes immediately.
- One route file is enough until the API grows beyond ~5 endpoints; then split by resource (e.g. `routes/game.ts`).
- Routes respond to the HTTP client before calling `runAiMove`, so the AI turn never blocks the HTTP response.

### `index.ts`

Entry point logic: calls `setupWebSocket()`, imports `routes/` (side effect), then calls `app.listen`.

- No business logic here.
- `server.ts` at the src root imports this file and nothing else.

## Import dependency graph

```
app  ←  routes
websocket  ←  ai, routes
game  ←  ai, routes
agent  ←  ai
```

- `routes/` and `ai/` are the only consumers of `websocket/sendMessage`.
- `server/index.ts` imports `app/` and `websocket/` (for `setupWebSocket`) and `routes/` (side effect).

## Adding a new REST endpoint

1. Add the route handler in `routes/index.ts`.
2. If the endpoint triggers agent work, call `runAiMove` from `ai/`.
3. If it needs to push a new WS event, add the type in `websocket/` and call `sendMessage`.
4. If it reads or writes game state, use functions from `game/store`.

---

# Game

Shared game state for the application, located in `backend/src/game/`.

## Directory structure

```
backend/src/game/
  types/      Player enum and Game type
  store/      In-memory game registry and CRUD functions
  index.ts    Re-exports everything from types/ and store/
```

## Layer rules

### `types/`

Pure type definitions — no runtime logic, no imports from other modules.

- `Player` enum maps the two players to their board symbols (`X`, `O`).
- `Game` type is the single source of truth for the shape of game state throughout the app. When a new field is needed (e.g. move history, scores), add it here first.
- Never import from `store/` or any other module.

### `store/`

In-memory game registry. The only place that holds mutable game state.

- `newGame()` — creates a fresh game value; does not persist it.
- `createGame(state)` — persists a game and returns a generated id.
- `getGame(id)` — retrieves current state or `undefined`.
- `saveGame(id, state)` — overwrites state (full replace, no partial merge).
- The `games` Map is private. Always go through these four functions.
- When replacing the in-memory store with a database, only this file changes.

### `index.ts`

Re-exports `Player`, `Game`, and all store functions. Consumers import from `game/` only — never from `game/types` or `game/store` directly.

## Import dependency graph

```
types  ←  store
```

- `server/routes` and `server/ai` import from `game/index.ts`.
- `agent/` must not import from `game/` — agent state is self-contained in `agent/state`.

## Adding a new game field

1. Add the field to `Game` in `types/index.ts`.
2. Initialise it in `newGame()` in `store/index.ts` if it has a default value.
3. Update `server/ai` to populate the field from the agent's `toolNode` output if the agent produces it.
4. Update `server/routes` or `server/websocket` if the field needs to be sent to the client.
