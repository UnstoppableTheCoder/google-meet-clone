import {
  HandRaisePayload,
  Participant,
  MediaOnPayload,
  EmojiReactionPayload,
  ChatMessage,
} from "@repo/types";
import { useMeeting } from "../store/meeting";
import { getWSConnection } from "@/lib/meeting/socket-manager";
import { redirect } from "next/navigation";
import { createPeerConnection } from "@/lib/meeting/peer-manager";
import { useChat } from "@/store/chat";
import { useMeetingMedia } from "@/store/meeting-media";
import { deleteMeetingParticipant } from "@/features/meeting/actions/meeting-participant";
import { saveEndMeeting } from "@/features/meeting/actions/meeting";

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

  const addNewParticipant = useMeeting.getState().addNewParticipant;
  const setNewlyJoinedParticipant =
    useMeeting.getState().setNewlyJoinedParticipant;
  const setLocalParticipantSettings =
    useMeeting.getState().setLocalParticipantSettings;

  const participant: Participant = {
    ...newParticipant,
    hasJoinedMeeting: true,
  };

  addNewParticipant(participant);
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

export async function handelDenyJoiningMeeting({
  newParticipant,
}: {
  newParticipant: Participant;
}) {
  console.log("Event: denyJoiningMeeting");
  const { userId, meetingId } = newParticipant;

  await deleteMeetingParticipant(userId, meetingId);

  const ws = getWSConnection();
  ws.close();
  redirect("/dashboard");
}

export function handleInformOthersAboutLeftParticipant({
  leftParticipant,
}: {
  leftParticipant: Participant;
}) {
  console.log("Event: informOthersAboutLeftParticipant");

  const removeLeftParticipant = useMeeting.getState().removeLeftParticipant;
  const setLeftParticipant = useMeeting.getState().setLeftParticipant;

  removeLeftParticipant(leftParticipant.userId); // Remove from the otherParticipants array
  setLeftParticipant(leftParticipant);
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

export async function handleEndMeeting(payload: null) {
  console.log("Event: handleEndMeeting");
  const resetMeeting = useMeeting.getState().resetMeeting;
  const resetMeetingMedia = useMeetingMedia.getState().resetMeetingMedia;
  const resetChat = useChat.getState().resetChat;
  const currentParticipant = useMeeting.getState().currentParticipant;
  const setIsEnded = useMeeting.getState().setIsEnded;
  if (!currentParticipant) return;

  setIsEnded(true);

  await saveEndMeeting(currentParticipant.userId, currentParticipant.meetingId);

  resetMeeting();
  resetMeetingMedia();
  resetChat();
  redirect("/dashboard");
}
