import { ChatMessage } from "@repo/types";

export interface State {
  chats: ChatMessage[];
}

export interface Actions {
  setChat: (chat: ChatMessage) => void;
  setChats: (chats: ChatMessage[]) => void;
  resetChat: () => void;
}
