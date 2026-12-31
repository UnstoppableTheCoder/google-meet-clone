import WebSocket, { WebSocketServer } from "ws";
import { labels, types } from "@repo/constants";
import { connections, meetings } from "./store/state";
import {
  handleNormalProcess,
  handleWebRTCProcess,
} from "./handlers/process.handler";
// import url from "url";
// import { URLSearchParams } from "url";
import { auth } from "@repo/auth";

const PORT = Number(process.env.PORT) || 8080;
const wss = new WebSocketServer({ port: PORT, host: "0.0.0.0" });

wss.on("listening", () => {
  console.log(`WebSocket connection is listening on port: ${PORT}`);
});

wss.on("connection", async (ws: WebSocket, req) => {
  console.log("WS connection established successfully");

  // const params = url.parse(req.url || "", true).query;
  // const params = new URLSearchParams(req.url?.split("?")[1]);
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  const params = url.searchParams;

  const connectionId = params.get("userId") || "";
  const meetingId = params.get("meetingId") || "";
  const token = params.get("token");

  let isAuthenticated = false;

  // Validate connection parameters.
  if (!connectionId || !meetingId || !token) {
    console.log("Missing connection information");
    ws.close(1008, "Missing connection information");
    return;
  }

  // Register error handler immediately.
  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });

  // Register message handler immediately.
  ws.on("message", async (message) => {
    if (!isAuthenticated) {
      console.log("Message received before authentication");
      ws.close(1008, "Authentication pending");
      return;
    }

    try {
      const parsedMessage = JSON.parse(message.toString());

      switch (parsedMessage.label) {
        case labels.NORMAL_PROCESS:
          handleNormalProcess(parsedMessage.data);
          break;

        case labels.WEBRTC_PROCESS:
          handleWebRTCProcess(parsedMessage.data, connectionId);
          break;

        default:
          console.log("Invalid Process Label:", parsedMessage.label);
      }
    } catch (error) {
      console.error("Error processing WebSocket message:", error);
    }
  });

  ws.on("close", () => {
    console.log("Event: disconnect");

    // Returns directly if there's no connection (Participant left the meeting)
    if (connections[connectionId] !== ws) {
      return;
    }

    // Remove only the current connection.
    delete connections[connectionId];

    const meeting = meetings[meetingId];
    if (!meeting) return;

    const disconnectedParticipant = meeting.participants.find(
      (participant) => participant.userId === connectionId,
    );

    // User disconnected before joining the meeting.
    if (!disconnectedParticipant) {
      const hostId = meeting.host?.userId;

      if (hostId) {
        connections[hostId]?.send(
          JSON.stringify({
            label: labels.NORMAL_PROCESS,
            data: {
              type: types.NOT_REQUESTING_TO_JOIN_MEETING,
              payload: { id: connectionId },
            },
          }),
        );
      }

      return;
    }

    // Participant disconnected after joining.
    disconnectedParticipant.isConnected = false;

    // Notify other participants.
    for (const participant of meeting.participants) {
      if (participant.userId === connectionId) continue;

      connections[participant.userId]?.send(
        JSON.stringify({
          label: labels.NORMAL_PROCESS,
          data: {
            type: types.INFORM_OTHERS_ABOUT_DISCONNECTED_PARTICIPANT,
            payload: { disconnectedParticipant },
          },
        }),
      );
    }
  });

  // Authenticate after registering event handlers.
  try {
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${token}`);
    const session = await auth.api.getSession({ headers });
    console.log({ session });

    if (!session || session.user.id !== connectionId) {
      console.log("Invalid session or user ID mismatch");
      ws.close(1008, "Unauthorized");
      return;
    }

    // The socket might have closed while authentication was running.
    if (ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const previousConnection = connections[connectionId];
    connections[connectionId] = ws;

    if (previousConnection && previousConnection !== ws) {
      previousConnection.close(4001, "New connection established");
    }

    isAuthenticated = true;

    // Inform frontend that authentication is complete.
    ws.send(
      JSON.stringify({
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.WS_AUTHENTICATED,
        },
      }),
    );

    console.log(`User ${connectionId} authenticated successfully`);
  } catch (error) {
    console.error("WebSocket authentication failed:", error);

    if (ws.readyState === WebSocket.OPEN) {
      ws.close(1011, "Authentication failed");
    }
  }
});
