import type { MimeType, Participant } from "./types";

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

export type ChatMessageType = "PUBLIC" | "PRIVATE";

export interface ChatFile {
  id: string;
  messageId: string;
  key: string;
  fileName: string;
  mimeType: MimeType | string;
  size: number;
  fileUrl?: string;
}

export interface ChatMessage {
  id: string;
  clientMessageId: string;
  type: ChatMessageType;
  senderId: string;
  recipientId: string | null;
  meetingId: string;
  message: string;
  files: ChatFile[];
  createdAt: Date;
  updatedAt: Date;
  status: "sending" | "sent" | "failed";
}

export interface LeaveMeetingPayload {
  leftParticipant: Participant;
}
