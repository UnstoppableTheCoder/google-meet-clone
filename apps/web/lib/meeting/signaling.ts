import { labels, types } from "@repo/constants";
import { useMeeting } from "@/store/meeting";
import {
  handleNormalProcess,
  handleWebRTCProcess,
} from "../../handlers/process.handler";

export const signaling = (ws: WebSocket) => {
  ws.onopen = () => {
    console.log("WebSocket connected. Waiting for authentication...");
  };

  ws.onmessage = (event) => {
    const parsedMessage = JSON.parse(event.data.toString());

    // Handle authentication separately.
    if (
      parsedMessage.label === labels.NORMAL_PROCESS &&
      parsedMessage.data.type === types.WS_AUTHENTICATED
    ) {
      const currentParticipant = useMeeting.getState().currentParticipant;

      if (!currentParticipant) {
        console.error("Current participant not found");
        return;
      }

      const message = {
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.ASK_TO_CONNECT,
          payload: {
            newParticipant: currentParticipant,
          },
        },
      };

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
        console.log("Sent ask_to_connect");
      }

      return;
    }

    // Handle other WebSocket messages.
    switch (parsedMessage.label) {
      case labels.NORMAL_PROCESS:
        handleNormalProcess(parsedMessage.data);
        break;

      case labels.WEBRTC_PROCESS:
        handleWebRTCProcess(parsedMessage.data);
        break;

      default:
        console.log("Invalid Process Label:", parsedMessage.label);
        break;
    }
  };

  ws.onerror = (event) => {
    console.log(event);
    console.log("Error connecting to websocket");
  };

  ws.onclose = async () => {
    console.log("Web socket connection closed");
    // const currentParticipant = useMeeting.getState().currentParticipant;
    // if (!currentParticipant) return;
  };
};
