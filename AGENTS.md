# Architecture

The backend is split into three top-level modules: `agent`, `server`, and `game`. Each is a directory under `backend/src/` with its own layered structure and a public `index.ts`.

Backend entry point: `backend/src/index.ts` → bootstraps the server.

Frontend entry point: `frontend/src/main.tsx` → mounts React with Redux `Provider`.

---

# Environment variables

All URLs, API keys, ports, and other environment-specific values live exclusively in `.env` at the repo root. **Never hardcode these values in source files.**

```
.env          # real values — gitignored, never committed
.env.example  # placeholder values — committed, kept in sync with .env
```

Current variables:

| Variable | Used by | Description |
|----------|---------|-------------|
| `LLM_BASE_URL` | backend | LLM API base URL |
| `LLM_API_KEY` | backend | LLM API key |
| `BACKEND_REST_URL` | frontend | Vite proxy target for REST |
| `BACKEND_WS_URL` | frontend | Vite proxy target for WebSocket |

**Backend** reads `.env` via `dotenv` loaded at startup in `backend/src/index.ts`. Access values through `process.env.VAR_NAME`.

**Frontend** reads `.env` via Vite's `loadEnv(mode, '../', '')` in `vite.config.ts` (the `'../'` points to the repo root). Values are used only in the config file — not exposed to browser code.

When adding a new variable:
1. Add it to `.env` with the real value.
2. Add it to `.env.example` with a safe placeholder.
3. Use it in code via `process.env.VAR_NAME` (backend) or the `env` object in `vite.config.ts` (frontend).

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
graph → nodes → model → tools → utils
graph → edges → utils
nodes → state
edges → state
graph → state
```

`A → B` means A imports B. Circular imports are forbidden. Only `server/ai` imports from `agent/index.ts`.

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
9. Update `README.md` — add the new capability to the Features section.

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
routes → app
routes → websocket
routes → game
ai → websocket
ai → game
ai → agent
```

`A → B` means A imports B. `routes/` and `ai/` are the only consumers of `websocket/sendMessage`. `server/index.ts` imports `app/` and `websocket/` (for `setupWebSocket`) and `routes/` (side effect).

## WebSocket protocol

Connection: `ws://HOST:3002?id=GAME_ID`. On connect the server immediately pushes the current game state if it exists.

All messages follow the envelope `{ type: string, payload: unknown }`.

| `type` | `payload` | Sent when |
|--------|-----------|-----------|
| `state` | `Game` object | Board changes after a move |
| `usage` | `number` (total tokens) | LLM responds with token count |
| `reasoning` | `string` chunk | LLM streams reasoning content |
| `agent` | `string` | Edge routing decision fires |

When adding a new message type: send it via `sendMessage(id, type, payload)` in `server/ai`, handle it in `store/sagas/gameSaga.ts` inside `watchWsChannel`, and dispatch the corresponding slice action.

## Adding a new REST endpoint

1. Add the route handler in `routes/index.ts`.
2. If the endpoint triggers agent work, call `runAiMove` from `ai/`.
3. If it needs to push a new WS event, add the type in `websocket/` and call `sendMessage`.
4. If it reads or writes game state, use functions from `game/store`.
5. Update `README.md` — add the new capability to the Features section.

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
store → types
```

`A → B` means A imports B. `server/routes` and `server/ai` import from `game/index.ts`. `agent/` must not import from `game/` — agent state is self-contained in `agent/state`.

## Note on TypeScript enums

The backend tsconfig does **not** set `erasableSyntaxOnly`, so TypeScript `enum` is allowed here. `Player` in `game/types/` is a real enum. Do not replace it with a `const` object unless the tsconfig changes.

## Adding a new game field

1. Add the field to `Game` in `types/index.ts`.
2. Initialise it in `newGame()` in `store/index.ts` if it has a default value.
3. Update `server/ai` to populate the field from the agent's `toolNode` output if the agent produces it.
4. Update `server/routes` or `server/websocket` if the field needs to be sent to the client.

---

# Frontend

The frontend is a React + Redux application located in `frontend/src/`.

## Directory structure

```
frontend/src/
  store/
    actions/      Semantic action constants and action creators
    sagas/        redux-saga workers and watchers
    selectors/    Reusable selector functions
    gameSlice.ts  Redux slice — state shape and reducers
    index.ts      Store setup with saga middleware
  components/
    Lobby/        Screen shown before a game starts
    Game/         Screen shown during an active game
    Board/        3×3 cell grid
    GameInfo/     Game ID and token usage display
    AgentLog/     Agent message and reasoning output
  App.tsx         Root component — routes between Lobby and Game
  main.tsx        Entry point — mounts React with Redux Provider
```

---

## Actions

Actions are defined in `store/actions/index.ts` as a `const` object (not `enum` — the project uses `erasableSyntaxOnly`) and typed action creator functions.

```ts
export const Game = {
  CREATE: 'GAME_CREATE',
  MOVE:   'GAME_MOVE',
  RESET:  'GAME_RESET',
} as const
```

Rules:
- Use a `const` object with `as const` instead of TypeScript `enum` — enums are banned by `erasableSyntaxOnly`.
- Name constants in `SCREAMING_SNAKE_CASE`, prefixed with the domain (`GAME_`, `USER_`, etc.).
- Each action creator returns a plain object `{ type, payload? } as const`.
- Export individual action type aliases (`GameMoveAction`, etc.) alongside the `GameAction` union so sagas can type their `action` argument precisely.
- Every action must have a corresponding saga watcher (see Sagas).

When adding a new action:
1. Add the constant to the `Game` object.
2. Write the action creator.
3. Export its type alias.
4. Add a watcher in `store/sagas/gameSaga.ts`.

---

## Sagas

All async logic and side effects live in `store/sagas/`. Components never call `fetch`, create WebSockets, or perform async work directly.

```
store/sagas/
  index.ts       rootSaga — combines all domain sagas with all()
  gameSaga.ts    watchers and workers for game actions
```

Rules:
- One worker saga per action. Name workers after the action: `createGameSaga`, `makeMoveSaga`, `resetGameSaga`.
- Use `takeLatest` for actions where only the most recent invocation matters (CREATE, RESET). Use `takeEvery` for actions that must all be processed (MOVE).
- Workers dispatch slice actions (`setLoading`, `setError`, etc.) via `put`. They never mutate state directly.
- WebSocket connections are managed inside sagas using `eventChannel`. Use `race` between the channel watcher and the cancellation action (`Game.RESET`) to close the socket cleanly.
- Workers read store state with `select`. Use `(s: any) => s.slice.field` to avoid circular imports between the saga and `store/index.ts`.
- Loading and error state follow this pattern in every worker:
  ```ts
  yield put(setLoading(true))
  yield put(setError(null))
  try { ... } catch (e) { yield put(setError(String(e))) }
  finally { yield put(setLoading(false)) }
  ```

When adding a new saga:
1. Write the worker function in `gameSaga.ts`.
2. Add `takeLatest` or `takeEvery` for it inside `gameSaga()`.
3. Ensure the corresponding action exists in `store/actions/`.

---

## Selectors

Selectors live in `store/selectors/index.ts` and are the only way components access store state.

Rules:
- Every `useSelector` call in a component must use a named selector — no inline `(s) => s.x` in components.
- Selectors are plain functions `(state: RootState) => value`. No memoisation needed until a selector performs expensive derivation.
- Import `RootState` from `store/index.ts`.

When adding a new piece of derived state, add a selector here before wiring it into a component.

---

## Components

Components live in `frontend/src/components/`. Each component is a directory with a single `index.tsx`.

Rules:
- One responsibility per component. If a component renders two unrelated sections, split it.
- Components do not contain async logic, `fetch` calls, or direct WebSocket usage — delegate to sagas via dispatch.
- Components read state exclusively through selectors (`useSelector(selectGame)`). No prop drilling of store data.
- Dispatch actions using action creators from `store/actions/` — never dispatch raw `{ type: string }` objects.

### Styles

All styles are written with **styled-components**. Inline `style={{}}` props and plain CSS files are forbidden.

Rules:
- Define styled primitives at the bottom of the file, after the component function.
- Name styled components as semantic elements, not visual descriptions: `InfoLine` not `GrayParagraph`, `Cell` not `SquareButton`.
- When a styled component needs a prop that must not reach the DOM, prefix it with `$`: `$dimmed`, `$active`. This uses styled-components v6 transient props and prevents React warnings.
- Shared styled primitives (e.g. a `Button` used in multiple components) go in a `components/ui/` directory, not duplicated across files.
- Do not use `createGlobalStyle` inside individual components — only in `main.tsx` or a dedicated `GlobalStyle` file if needed.

```ts
// correct — semantic name, transient prop
const Cell = styled.button<{ $dimmed: boolean }>`
  opacity: ${({ $dimmed }) => ($dimmed ? 0.6 : 1)};
`

// wrong — inline style
<button style={{ opacity: loading ? 0.6 : 1 }} />
```

### Event handlers

- Every event handler is a named arrow function defined inside the component body.
- Naming convention: `handle` + event name — `handleClick`, `handleCellClick`, `handleSubmit`, etc.
- When the handler needs a parameter (e.g. cell index), the arrow receives it: `const handleCellClick = (position: number) => dispatch(gameMove(position))`.
- Pass the named function to the JSX prop, not an inline lambda: `onClick={handleClick}`, not `onClick={() => dispatch(...)}`.

```ts
const handleClick = () => dispatch(gameCreate())
const handleCellClick = (position: number) => dispatch(gameMove(position))
```

---

## TypeScript constraints

The frontend `tsconfig.app.json` enables two strict flags that affect how you write imports:

- **`erasableSyntaxOnly`** — TypeScript `enum` is forbidden because it emits runtime code. Use a `const` object with `as const` instead (see Actions section).
- **`verbatimModuleSyntax`** — Type-only imports must use `import type`. If you import only a type, write `import type { Foo } from './foo'`. Mixing value and type imports in one statement is fine: `import { value, type Foo } from './foo'`.

## Import dependency graph

```
store/sagas → store/actions
store/sagas → store/gameSlice
components → store/actions
components → store/selectors
store/selectors → store/index
store/index → store/gameSlice
App → components
App → store/selectors
main → store/index
```

`A → B` means A imports B. Components must not import from `store/sagas/` or `store/gameSlice` directly. Sagas must not import from `components/`.

---

## Adding a new feature (end-to-end example)

1. Add the action constant and creator to `store/actions/index.ts`.
2. Add the state field to `gameSlice.ts` if new data needs to be stored.
3. Add the selector to `store/selectors/index.ts`.
4. Write the saga worker and register the watcher in `store/sagas/gameSaga.ts`.
5. Create the component in `components/` with a named arrow handler that dispatches the action.
6. Wire the component into the appropriate parent (`Game` or `App`).
7. Run `npx tsc --noEmit` from `frontend/` to verify there are no type errors.
8. Update `README.md` — add the new capability to the Features section.
