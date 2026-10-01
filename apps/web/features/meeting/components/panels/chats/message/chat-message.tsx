import React from "react";
import { useMeeting } from "@/store/meeting";
import ReceivedMessage from "./received-message";
import SentMessage from "./sent-message";
import { cn } from "@repo/ui/lib/utils";
import { ChatMessage as ChatMessageType } from "@repo/types";

export default function ChatMessage({ chat }: { chat: ChatMessageType }) {
  const currentParticipant = useMeeting((state) => state.currentParticipant);
  if (!currentParticipant) return null;

  const isSender = currentParticipant.userId === chat.senderId;

  return (
    <div
      className={cn("flex w-full", isSender ? "justify-end" : "justify-start")}
    >
      <div className="max-w-[88%]">
        {isSender ? (
          <SentMessage chat={chat} currentParticipant={currentParticipant} />
        ) : (
          <ReceivedMessage chat={chat} />
        )}
      </div>
    </div>
  );
}
