import {
  HandRaisePayload,
  Participant,
  MediaOnPayload,
  EmojiReactionPayload,
  ChatMessage,
} from "@repo/types";
import { useMeeting } from "../store/meeting";
import { closeWsConnection } from "@/lib/meeting/socket-manager";
import { redirect } from "next/navigation";
import { createPeerConnection } from "@/lib/meeting/peer-manager";
import { useChat } from "@/store/chat";
import { useMeetingMedia } from "@/store/meeting-media";
import { deleteMeetingParticipant } from "@/features/meeting/actions/meeting-participant";
import { saveEndMeeting } from "@/features/meeting/actions/meeting";
import { cleanupMeetingResources } from "@/lib/meeting/cleanup";

const reactionTimers = new Map();

export function handleConnectHost({ host }: { host: Participant }) {
  console.log("Event: connectHost");

  const setHost = useMeeting.getState().setHost;
  setHost({
    ...host,
    hasJoinedMeeting: true,
  });
}

export function handleRequestToJoinMeeting({
  newParticipant,
}: {
  newParticipant: Participant;
}) {
  console.log("Event: requestToJoinMeeting");

  const { setJoiningParticipants } = useMeeting.getState();
  setJoiningParticipants(newParticipant);
}

export function handleNotRequestingToJoinMeeting({ id }: { id: string }) {
  const removeJoiningParticipant =
    useMeeting.getState().removeJoiningParticipant;

  removeJoiningParticipant(id);
}

export function handleInformOthersAboutNewParticipant({
  newParticipant,
}: {
  newParticipant: Participant;
}) {
  console.log("Event: informOthersAboutNewParticipant");

  const setNewlyJoinedParticipant =
    useMeeting.getState().setNewlyJoinedParticipant;
  const setLocalParticipantSettings =
    useMeeting.getState().setLocalParticipantSettings;

  const participant: Participant = {
    ...newParticipant,
    hasJoinedMeeting: true,
  };

  setNewlyJoinedParticipant(participant);
  setLocalParticipantSettings(participant.userId, {
    micOn: true,
    cameraOn: true,
  });
  createPeerConnection(newParticipant.userId);
}

export function handleInformNewParticipantAboutOthers({
  otherParticipants,
  newParticipant,
}: {
  otherParticipants: Participant[];
  newParticipant: Participant;
}) {
  console.log("Event: informNewParticipantAboutOthers");

  const setOtherParticipants = useMeeting.getState().setOtherParticipants;
  const setCurrentParticipant = useMeeting.getState().setCurrentParticipant;
  const setLocalParticipantSettings =
    useMeeting.getState().setLocalParticipantSettings;

  setCurrentParticipant({
    ...newParticipant,
    hasJoinedMeeting: true,
  });

  const participants = otherParticipants.map((participant) => ({
    ...participant,
    hasJoinedMeeting: true,
  }));
  setOtherParticipants(participants);

  // Set Local Settings for newParticipant
  setLocalParticipantSettings(newParticipant.userId, {
    cameraOn: newParticipant.cameraOn,
    micOn: newParticipant.micOn,
  });

  // Set Local Settings for otherParticipants
  participants.forEach((p) => {
    setLocalParticipantSettings(p.userId, {
      cameraOn: true,
      micOn: true,
    });
  });

  // Create Peer Connections for other participants
  otherParticipants.forEach((participant) => {
    createPeerConnection(participant.userId);
  });
}

export function handleInformOthersAboutReconnectedParticipant({
  reconnectedParticipant,
}: {
  reconnectedParticipant: Participant;
}) {
  console.log("Event: informOthersAboutReconnectedParticipant");

  const setReconnectedParticipant =
    useMeeting.getState().setReconnectedParticipant;
  const setLocalParticipantSettings =
    useMeeting.getState().setLocalParticipantSettings;

  const participant: Participant = {
    ...reconnectedParticipant,
    hasJoinedMeeting: true,
  };

  setReconnectedParticipant(participant);

  setLocalParticipantSettings(participant.userId, {
    micOn: true,
    cameraOn: true,
  });
  createPeerConnection(reconnectedParticipant.userId);
}

export function handleInformReconnectedParticipantAboutOthers({
  otherParticipants,
  reconnectedParticipant,
}: {
  otherParticipants: Participant[];
  reconnectedParticipant: Participant;
}) {
  console.log("Event: informReconnectedParticipantAboutOthers");

  const setOtherParticipants = useMeeting.getState().setOtherParticipants;
  const setCurrentParticipant = useMeeting.getState().setCurrentParticipant;
  const setLocalParticipantSettings =
    useMeeting.getState().setLocalParticipantSettings;

  setCurrentParticipant({
    ...reconnectedParticipant,
    hasJoinedMeeting: true,
  });

  const participants = otherParticipants.map((participant) => ({
    ...participant,
    hasJoinedMeeting: true,
  }));
  setOtherParticipants(participants);

  // Set Local Settings for newParticipant
  setLocalParticipantSettings(reconnectedParticipant.userId, {
    cameraOn: reconnectedParticipant.cameraOn,
    micOn: reconnectedParticipant.micOn,
  });

  // Set Local Settings for otherParticipants
  participants.forEach((p) => {
    setLocalParticipantSettings(p.userId, {
      cameraOn: true,
      micOn: true,
    });
  });

  // Create Peer Connections for other participants
  otherParticipants.forEach((participant) => {
    createPeerConnection(participant.userId);
  });
}

export async function handleDenyJoiningMeeting({
  newParticipant,
}: {
  newParticipant: Participant;
}) {
  console.log("Event: denyJoiningMeeting");

  const { userId, meetingId } = newParticipant;

  try {
    await deleteMeetingParticipant(userId, meetingId);
  } catch (error) {
    console.error("Failed to delete meeting participant:", error);
  } finally {
    closeWsConnection();
    redirect("/dashboard");
  }
}

export function handleInformOthersAboutLeftParticipant({
  leftParticipant,
}: {
  leftParticipant: Participant;
}) {
  console.log("Event: informOthersAboutLeftParticipant");

  const meetingStore = useMeeting.getState();
  const mediaStore = useMeetingMedia.getState();

  // Remove the participant from the speaking state
  mediaStore.removeParticipantSpeaking(leftParticipant.userId);

  // Update participant lists and trigger the leave notification
  meetingStore.setLeftParticipant(leftParticipant);
}

export function handleInformOthersAboutDisconnectedParticipant({
  disconnectedParticipant,
}: {
  disconnectedParticipant: Participant;
}) {
  console.log("Event: informOthersAboutDisconnectedParticipant");

  const setDisconnectedParticipant =
    useMeeting.getState().setDisconnectedParticipant;

  setDisconnectedParticipant(disconnectedParticipant);
}

export function handleReceiveMessage(chat: ChatMessage) {
  console.log("Event: receiveMessage");

  const setChat = useChat.getState().setChat;
  setChat(chat);
}

export function handleMessageSendAck(messageSendAckData: {
  messageId: string;
  clientMessageId: string;
  status: "sent" | "failed";
}) {
  console.log("Event: messageSendAck");

  const acknowledgeChat = useChat.getState().acknowledgeChat;
  acknowledgeChat(messageSendAckData);
}

export function handleHandRaise(payload: HandRaisePayload) {
  console.log("Event: HandRaise");

  const { handRaise, handRaiserId } = payload;

  const setOtherParticipantHandRaise =
    useMeeting.getState().setOtherParticipantHandRaise;
  setOtherParticipantHandRaise(handRaise, handRaiserId);
}

export function handleMediaOn(payload: MediaOnPayload) {
  console.log("Event: mediaOn");

  const setOtherParticipantRemoteMediaOn =
    useMeeting.getState().setOtherParticipantRemoteMediaOn;

  setOtherParticipantRemoteMediaOn(payload);
}

export function handleEmojiReaction(payload: EmojiReactionPayload) {
  console.log("Event: Emoji Reaction");
  const { setReaction, removeReaction } = useMeetingMedia.getState();

  const id = `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const left = 30 + Math.random() * 40;

  setReaction(id, payload.reaction, left);

  const timer = setTimeout(() => {
    removeReaction(id);
    reactionTimers.delete(id);
  }, 2700);

  reactionTimers.set(id, timer);
}

export async function handleMeetingEnded(payload: null) {
  console.log("Event: handleEndMeeting");

  const meetingStore = useMeeting.getState();

  if (meetingStore.isEnded) return;

  const currentParticipant = meetingStore.currentParticipant;
  if (!currentParticipant) return;

  meetingStore.setIsEnded(true);

  try {
    await saveEndMeeting(
      currentParticipant.userId,
      currentParticipant.meetingId,
    );
  } catch (error) {
    console.error("Failed to save meeting end:", error);
  } finally {
    // Clean up WebSocket, WebRTC and media resources.
    cleanupMeetingResources();

    // Reset Zustand stores.
    useMeetingMedia.getState().resetMeetingMedia();
    useChat.getState().resetChat();
    useMeeting.getState().resetMeeting();

    // Navigate to dashboard.
    redirect("/dashboard");
  }
}
