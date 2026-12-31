import type {
  HandRaisePayload,
  LeaveMeetingPayload,
  MediaOnPayload,
  EmojiReactionPayload,
  Participant,
  ChatMessage,
} from "@repo/types";
import { connections, meetings } from "../store/state";
import { labels, types } from "@repo/constants";
import {
  handleIsAlreadyParticipant,
  informNewParticipantAboutOthers,
  informOthersAboutLeftParticipant,
  informOthersAboutNewParticipant,
  informParticipantsAboutMeetingEnded,
} from "../services/socket.service";
import { prisma } from "@repo/db";

export function handleAskToConnect({
  newParticipant,
}: {
  newParticipant: Participant;
}) {
  console.log("Event: askToConnect");

  const { meetingId, userId } = newParticipant;

  if (!meetings[meetingId]) {
    meetings[meetingId] = {
      meetingId,
      host: null,
      participants: [],
    };
  }

  const meeting = meetings[meetingId];

  const isAlreadyParticipant = meeting.participants.some(
    (p) => p.userId === userId,
  );
  if (isAlreadyParticipant) {
    handleIsAlreadyParticipant(newParticipant, meeting);
    return;
  }

  if (!meeting.host) {
    newParticipant.isHost = true;
    meeting.host = { ...newParticipant, isConnected: true };
    meeting.participants.push({ ...newParticipant, isConnected: true });

    // Inform the host about himself
    const ws = connections[userId];
    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.CONNECT_HOST,
        payload: { host: newParticipant },
      },
    };

    // Notify the host about himself
    ws?.send(JSON.stringify(message));
    console.log("Connect host event sent");
    return;
  }

  // Notify the host about the joining of the new user
  const ws = connections[meeting.host.userId];

  const message = {
    label: labels.NORMAL_PROCESS,
    data: {
      type: types.REQUEST_TO_JOIN_MEETING,
      payload: { newParticipant },
    },
  };

  ws?.send(JSON.stringify(message));
}

export function handleGrantJoiningPermission({
  granted,
  newParticipant,
}: {
  granted: boolean;
  newParticipant: Participant;
}) {
  console.log("Event: grantJoiningPermission");

  const meeting = meetings[newParticipant.meetingId];
  if (!meeting) {
    console.log("Meeting doesn't exist");
    return;
  }

  const otherParticipants: Participant[] = JSON.parse(
    JSON.stringify(meeting.participants),
  );

  if (granted) {
    meeting.participants.push({ ...newParticipant, isConnected: true });

    // Inform others about the new participant
    informOthersAboutNewParticipant(otherParticipants, newParticipant);

    // Inform new participant about others
    informNewParticipantAboutOthers(otherParticipants, newParticipant);
  } else {
    // send deny message
    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.DENY_JOINING_MEETING,
        payload: { newParticipant },
      },
    };

    const ws = connections[newParticipant.userId];
    ws?.send(JSON.stringify(message));
  }
}

export async function handleSendMessage(payload: ChatMessage) {
  const { meetingId, senderId, recipientId } = payload;
  const meeting = meetings[meetingId];

  // Save Chat to DB
  // Make sure the sender belongs to this meeting.
  const member = await prisma.meetingParticipant.findFirst({
    where: {
      meetingId: payload.meetingId,
      userId: payload.senderId,
    },
  });

  if (!member) {
    return {
      success: false,
      message: "You are not a participant of this meeting",
    };
  }

  let {
    files,
    clientMessageId,
    id,
    createdAt,
    updatedAt,
    status,
    ...messageData
  } = payload;

  // Removing fileUrl from file data
  files = files.map((file) => {
    let { fileUrl, ...fileData } = file;
    return fileData;
  });

  const senderWs = connections[senderId];

  try {
    const savedMessage = await prisma.chatMessage.create({
      data: {
        ...messageData,
        files: {
          create: files.map((file) => {
            let { fileUrl, messageId, ...fileData } = file;

            return { ...fileData };
          }),
        },
      },
      include: {
        files: true,
      },
    });

    const messagePayload = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.RECEIVE_MESSAGE,
        payload: {
          ...savedMessage,
          clientMessageId: payload.clientMessageId,
          status: "sent",
        },
      },
    };

    const messageSendAckPayload = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.MESSAGE_SEND_ACK,
        payload: {
          messageId: savedMessage.id,
          clientMessageId: payload.clientMessageId,
          status: "sent",
        },
      },
    };

    // Acknowledge the sender
    senderWs?.send(JSON.stringify(messageSendAckPayload));

    // Public Message
    if (recipientId === null) {
      // Send message to other participants
      const otherParticipants = meeting?.participants.filter(
        (participant) => participant.userId !== senderId,
      );

      otherParticipants?.forEach((participant) => {
        const ws = connections[participant.userId];
        ws?.send(JSON.stringify(messagePayload));
      });

      // Private Message
    } else {
      const ws = connections[recipientId];
      ws?.send(JSON.stringify(messagePayload));
    }
  } catch (error) {
    console.log("Error saving the message in db: ", error);

    const messageSendAckPayload = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.MESSAGE_SEND_ACK,
        payload: {
          clientMessageId,
          messageId: null,
          status: "failed",
        },
      },
    };

    // Acknowledge the sender about the error
    senderWs?.send(JSON.stringify(messageSendAckPayload));
  }
}

export function handleHandRaise(payload: HandRaisePayload) {
  const { handRaiserId, meetingId } = payload;

  const meeting = meetings[meetingId];
  if (!meeting) return;

  const otherParticipants = meeting.participants.filter(
    (p) => p.userId !== handRaiserId,
  );

  otherParticipants.forEach((participant) => {
    const ws = connections[participant.userId];

    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.HAND_RAISE,
        payload,
      },
    };

    ws?.send(JSON.stringify(message));
  });
}

export function handleMediaOn(payload: MediaOnPayload) {
  const { participantId, meetingId, cameraOn, micOn } = payload;

  const meeting = meetings[meetingId];
  if (!meeting) return;

  const participant = meeting.participants.find(
    (p) => p.userId === participantId,
  );
  if (!participant) return;

  // No changes
  if (participant.cameraOn === cameraOn && participant.micOn === micOn) {
    return;
  }

  // Update authoritative state
  participant.cameraOn = cameraOn;
  participant.micOn = micOn;

  if (participant.isHost && meeting.host) {
    meeting.host.cameraOn = cameraOn;
    meeting.host.micOn = micOn;
  }

  // Broadcast the updated state
  const message = JSON.stringify({
    label: labels.NORMAL_PROCESS,
    data: {
      type: types.MEDIA_ON,
      payload: {
        participantId,
        meetingId,
        cameraOn: participant.cameraOn,
        micOn: participant.micOn,
      },
    },
  });

  meeting.participants.forEach((p) => {
    if (p.userId === participantId) return;

    connections[p.userId]?.send(message);
  });
}

export function handleEmojiReaction(payload: EmojiReactionPayload) {
  const { participantId, meetingId } = payload;

  const meeting = meetings[meetingId];
  if (!meeting) return;

  const participant = meeting.participants.find(
    (p) => p.userId === participantId,
  );
  if (!participant) return;

  // Broadcast the updated state
  const message = JSON.stringify({
    label: labels.NORMAL_PROCESS,
    data: {
      type: types.EMOJI_REACTION,
      payload,
    },
  });

  meeting.participants.forEach((p) => {
    if (p.userId === participantId) return;

    connections[p.userId]?.send(message);
  });
}

export function handleLeaveMeeting({ leftParticipant }: LeaveMeetingPayload) {
  const meetingId = leftParticipant.meetingId;
  const meeting = meetings[meetingId];

  if (!meeting) return;

  const leftParticipantIndex = meeting.participants.findIndex(
    (participant) => participant.userId === leftParticipant.userId,
  );

  // Participant doesn't exist.
  if (leftParticipantIndex === -1) return;

  // Remove participant from meeting.
  meeting.participants.splice(leftParticipantIndex, 1);

  // Remove and close their WebSocket connection.
  const participantWs = connections[leftParticipant.userId];

  if (participantWs) {
    delete connections[leftParticipant.userId];

    if (participantWs.readyState === WebSocket.OPEN) {
      participantWs.close(1000, "Left meeting");
    }
  }

  // Delete meeting if nobody remains.
  if (meeting.participants.length === 0) {
    delete meetings[meetingId];
    return;
  }

  const isHost = meeting.host?.userId === leftParticipant.userId;
  // Handle host departure.
  if (isHost) {
    const newHost = meeting.participants.find(
      (participant) => participant.isConnected,
    );

    if (!newHost) {
      // Notify connected participants if any - in case, if someone got connected after disconnection
      informParticipantsAboutMeetingEnded(meeting);

      // Close remaining active connections.
      for (const participant of meeting.participants) {
        const ws = connections[participant.userId];

        if (ws) {
          delete connections[participant.userId];

          if (ws.readyState === WebSocket.OPEN) {
            ws.close(1000, "Meeting ended");
          }
        }
      }

      delete meetings[meetingId];
      return;
    }

    newHost.isHost = true;
    meeting.host = newHost;

    connections[newHost.userId]?.send(
      JSON.stringify({
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.CONNECT_HOST,
          payload: { host: newHost },
        },
      }),
    );
  }

  // Notify remaining participants.
  informOthersAboutLeftParticipant(meeting, leftParticipant);
}

export function handleEndMeeting({
  participant,
}: {
  participant: Participant;
}) {
  if (!participant.isHost) return;

  const meetingId = participant.meetingId;
  const meeting = meetings[meetingId];

  meeting?.participants.forEach((p) => {
    if (p.userId === participant.userId) {
      delete connections[p.userId];
      return;
    }

    const participantId = p.userId;
    const ws = connections[participantId];
    if (!ws) return;

    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.END_MEETING,
        payload: null,
      },
    };

    ws.send(JSON.stringify(message));
    delete connections[participantId];
  });

  delete meetings[meetingId];
}
