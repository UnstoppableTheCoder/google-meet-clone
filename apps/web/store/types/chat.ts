import { ChatMessage } from "@repo/types";

export interface State {
  chats: ChatMessage[];
}

export interface Actions {
  setChat: (chat: ChatMessage) => void;
  setChats: (chats: ChatMessage[]) => void;
  acknowledgeChat: ({
    messageId,
    clientMessageId,
    status,
  }: {
    messageId?: string;
    clientMessageId: string;
    status: "sent" | "failed";
  }) => void;
  retryChat: (clientMessageId: string) => void;
  removeChat: (clientMessageId: string) => void;
  resetChat: () => void;
}
