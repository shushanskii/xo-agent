import { app } from "./app";
import { setupWebSocket } from "./websocket";
import "./routes";

setupWebSocket();

app.listen(3001, '0.0.0.0', () => {
  console.log("REST API: http://localhost:3001");
  console.log("WebSocket: ws://localhost:3002?id=...");
});
