import type { Participant } from "./participant";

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

export interface LeaveMeetingPayload {
  leftParticipant: Participant;
}

export type ActivePanel = "none" | "chats" | "participants";
