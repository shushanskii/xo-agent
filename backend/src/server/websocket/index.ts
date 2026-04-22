import { WebSocketServer } from "ws";
import { getGame } from "../../game";

export const wss = new WebSocketServer({ host: '0.0.0.0', port: 3002 });

const connections = new Map<string, any>();

export const sendMessage = (id: string, type: string, message: unknown) => {
  const ws = connections.get(id);
  if (!ws || ws.readyState !== 1) {
    return;
  }

  ws.send(
    JSON.stringify({
      type,
      payload: message,
    })
  );
};

export const setupWebSocket = () => {
  wss.on("connection", (ws, req) => {
    const url = new URL(req.url!, "http://localhost");
    const id = url.searchParams.get("id");

    if (!id) {
      ws.close();
      return;
    }

    connections.set(id, ws);

    const state = getGame(id);
    if (state) {
      sendMessage(id, "state", state);
    }

    ws.on("close", () => {
      connections.delete(id);
    });
  });
};
