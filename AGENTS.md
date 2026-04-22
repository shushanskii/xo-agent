# Agent Architecture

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
  index.ts    Public API — exports consumed by server.ts
```

Each directory has a single `index.ts`. Add files inside a directory only when a module grows large enough to split; keep the public surface in `index.ts`.

---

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
- When adding a field: add it to `TicTacToeState`, update the relevant node to return it, and update `server.ts` if the field must be sent to the client.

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

Public API consumed by `server.ts`.

- Export only what `server.ts` needs: currently `graph` and `TicTacToeState`.
- Do not expose internal modules (nodes, edges, model) from here.

---

## Import dependency graph

```
utils  ←  tools  ←  model  ←  nodes  ←  graph
                              edges  ←  graph
state  ←  nodes, edges, graph
```

- Arrows point in the direction of the import.
- Circular imports are forbidden.
- `server.ts` imports only from `agent/index.ts`.

---

## Streaming to the client

`server.ts` consumes three stream modes from `graph.stream(...)`:

| Mode | What it carries | WS message type |
|------|----------------|-----------------|
| `messages` | Token usage, reasoning content | `usage`, `reasoning` |
| `custom` | Edge routing decisions via `config.writer(...)` | `agent` |
| `updates` | Node output (e.g. `toolNode` result) | `state` |

When a new node needs to send data to the client in real time, use `config.writer(...)` inside the node and handle the `custom` message in `server.ts`.

---

## Adding a new game action (end-to-end example)

1. Add any helper logic to `utils/`.
2. Define a new LangChain tool in `tools/index.ts` and register it in `model/index.ts`.
3. Add state fields in `state/index.ts` if the action produces new persistent data.
4. Implement the node in `nodes/index.ts`.
5. Add routing logic in `edges/index.ts` if the action requires conditional branching.
6. Register the node and edges in `graph/index.ts`.
7. Update `agent/index.ts` if new exports are needed by `server.ts`.
8. Run `npx tsc --noEmit` from `backend/` to verify there are no type errors.
