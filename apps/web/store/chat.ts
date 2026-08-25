import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { Actions, State } from "./types/chat-types";
import { ChatMessage } from "@repo/types";

export const useChat = create<State & Actions>()(
  devtools((set) => ({
    chats: [],

    setChat: (chat: ChatMessage) =>
      set((state) => ({ chats: [...state.chats, chat] })),

    setChats: (chats: ChatMessage[]) => set((state) => ({ chats })),

    resetChat: () => {
      set({ chats: [] });
    },
  })),
);
