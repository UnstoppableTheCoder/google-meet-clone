import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { Actions, State } from "./types/chat";
import { ChatMessage } from "@repo/types";

export const useChat = create<State & Actions>()(
  devtools(
    (set) => ({
      chats: [],

      setChat: (chat: ChatMessage) =>
        set(
          (state) => {
            const exists = state.chats.some(
              (item) => item.clientMessageId === chat.clientMessageId,
            );

            if (exists) return state;

            return {
              chats: [...state.chats, chat],
            };
          },
          false,
          "/chat/setChat",
        ),

      setChats: (chats) => set({ chats }, false, "/chat/setChats"),

      acknowledgeChat: ({
        messageId,
        clientMessageId,
        status,
      }: {
        messageId?: string;
        clientMessageId: string;
        status: "sent" | "failed";
      }) =>
        set(
          (state) => ({
            chats: state.chats.map((chat) =>
              chat.clientMessageId === clientMessageId
                ? {
                    ...chat,
                    ...(messageId && { id: messageId }),
                    status,
                  }
                : chat,
            ),
          }),
          false,
          "/chat/acknowledgeChat",
        ),

      retryChat: (clientMessageId: string) =>
        set(
          (state) => ({
            chats: state.chats.map((chat) =>
              chat.clientMessageId === clientMessageId &&
              chat.status === "failed"
                ? { ...chat, status: "sending" }
                : chat,
            ),
          }),
          false,
          "/chat/retryChat",
        ),

      removeChat: (clientMessageId: string) =>
        set(
          (state) => ({
            chats: state.chats.filter(
              (chat) => chat.clientMessageId !== clientMessageId,
            ),
          }),
          false,
          "/chat/removeChat",
        ),

      resetChat: () => set({ chats: [] }, false, "/chat/resetChat"),
    }),
    {
      name: "ChatStore",
    },
  ),
);
