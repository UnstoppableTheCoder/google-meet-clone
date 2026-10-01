export type MimeType =
  | "application/pdf"
  | "image/png"
  | "image/jpeg"
  | "image/svg+xml"
  | "video/mp4"
  | "video/webm"
  | "application/zip";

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
  clientMessageId?: string; // Just for updating the id once message is saved in db
  type: ChatMessageType;
  senderId: string;
  recipientId: string | null;
  meetingId: string;
  message: string;
  files: ChatFile[];
  createdAt: Date;
  updatedAt: Date;
  status: ChatMessageStatus;
}

export type ChatMessageStatus = "sending" | "sent" | "failed";

export type ChatMessageAckStatus = "sent" | "failed";
