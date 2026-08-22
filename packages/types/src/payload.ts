import type { File, Participant } from "./types";

export interface HandRaisePayload {
  handRaise: boolean;
  handRaiserId: string;
  meetingId: string;
}

export interface MediaOnPayload {
  cameraOn: boolean;
  micOn: boolean;
  participantId: string;
  meetingId: string;
}

export interface EmojiReactionPayload {
  reaction: string;
  participantId: string;
  meetingId: string;
}

export interface ChatPayload {
  id: string | null; // DB ID
  clientMessageId: string; // FE-generated
  senderId: string;
  meetingId: string;
  chatMessage: string;
  recipientId: string | null;
  type: "PUBLIC" | "PRIVATE";
  files: File[];
  status: "sending" | "sent" | "failed";
  createdAt: string;
}

export interface LeaveMeetingPayload {
  leftParticipant: Participant;
}
