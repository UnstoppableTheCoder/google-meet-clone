"use client";

import React, {
  ChangeEvent,
  Dispatch,
  KeyboardEvent,
  SetStateAction,
  useRef,
  useState,
} from "react";
import { ChevronDown, Loader, Paperclip, Send } from "lucide-react";
import { getWSConnection } from "@/lib/meeting/socket-manager";
import { useChat } from "@/store/chat";
import { useMeeting } from "@/store/meeting";
import { capitalizeName } from "@/utils/capitalize";
import { labels, types } from "@repo/constants";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { v4 as uuidv4 } from "uuid";
import { FileType } from "./chat-input";
import { ChatMessage } from "@repo/types";
import { file } from "better-auth";

type Recipient = {
  id: string | null;
  name: string;
};

type ChatInputContainerProps = {
  files: FileType[];
  setFiles: Dispatch<SetStateAction<FileType[]>>;
};

export default function ChatInputContainer({
  files,
  setFiles,
}: ChatInputContainerProps) {
  const [chatMessage, setChatMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  const [recipient, setRecipient] = useState<Recipient>({
    id: null,
    name: "everyone",
  });

  const currentParticipant = useMeeting((state) => state.currentParticipant);
  const otherParticipants = useMeeting((state) => state.otherParticipants);

  const setChat = useChat((state) => state.setChat);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;

    if (!selectedFiles || selectedFiles.length === 0) {
      return;
    }

    setUploading(true);

    try {
      for (const file of Array.from(selectedFiles)) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/generate-upload-url", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error("Failed to generate upload URL");
        }

        const { uploadUrl, fileName, key, mimeType, size } =
          await response.json();

        // Actually wait for the S3 upload to finish.
        const uploadResponse = await fetch(uploadUrl, {
          method: "PUT",
          body: file,
          headers: {
            "Content-Type": file.type,
          },
        });

        if (!uploadResponse.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        const fileUrl = URL.createObjectURL(file);

        setFiles((prev) => [
          ...prev,
          {
            fileName,
            key,
            mimeType,
            size,
            fileUrl,
          },
        ]);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSend = async () => {
    if (!currentParticipant || uploading) {
      return;
    }

    if (!chatMessage.trim() && files.length === 0) {
      return;
    }

    const isPrivate = recipient.id !== null;

    const clientMessageId = uuidv4();

    const chatPayload: ChatMessage = {
      id: clientMessageId,
      clientMessageId: clientMessageId,
      senderId: currentParticipant.userId,
      recipientId: recipient.id,
      meetingId: currentParticipant.meetingId,
      message: chatMessage.trim(),
      files: files.map((file) => ({
        ...file,
        id: uuidv4(),
        messageId: clientMessageId,
      })),
      type: isPrivate ? "PRIVATE" : "PUBLIC",
      createdAt: new Date(),
      updatedAt: new Date(),
      status: "sending",
    };

    try {
      // Update local chat immediately.
      setChat(chatPayload);

      // Send through WebSocket.
      const ws = getWSConnection();
      if (ws) {
        ws.send(
          JSON.stringify({
            label: labels.NORMAL_PROCESS,
            data: {
              type: types.SEND_MESSAGE,
              payload: chatPayload,
            },
          }),
        );
      }

      // Persist in database.
      //todo: Right flow -> Send the message - save it in db -> acknowledge yourself & broadcast to others
      // const result = await saveChatToDB({
      //   clientMessageId: chatPayload.clientMessageId,
      //   meetingId: chatPayload.meetingId,
      //   message: chatPayload.message,
      //   recipientId: chatPayload.recipientId,
      //   senderId: chatPayload.senderId,
      //   type: chatPayload.type,
      //   files: files.map((file) => {
      //     const { fileUrl, ...fileData } = file;
      //     return fileData;
      //   }),
      // });

      // if (!result.success) {
      //   console.error("Failed to save chat:", result.message);
      //   return;
      // }

      // Clear input only after successful DB save.
      setChatMessage("");
      setFiles([]);

      setRecipient({
        id: null,
        name: "everyone",
      });
    } catch (error) {
      console.error("Failed to send chat:", error);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleRecipientChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;

    if (value === "everyone") {
      setRecipient({
        id: null,
        name: "everyone",
      });

      return;
    }

    const participant = otherParticipants.find((p) => p.userId === value);

    if (!participant) {
      return;
    }

    setRecipient({
      id: participant.userId,
      name: participant.username,
    });
  };

  return (
    <div className="flex w-full flex-col gap-2 p-3">
      {/* Send-to selector */}
      <div className="relative">
        <select
          value={recipient.id ?? "everyone"}
          onChange={handleRecipientChange}
          className="w-full cursor-pointer appearance-none rounded-full border border-white/10 bg-white/5 py-1.5 pl-3 pr-8 text-xs text-white outline-none transition-colors hover:bg-white/10 focus:ring-2 focus:ring-blue-500/40"
          style={{ colorScheme: "dark" }}
        >
          <option value="everyone" className="bg-[#1a1d23] text-white">
            Send to Everyone
          </option>

          {otherParticipants.map((participant) => (
            <option
              key={participant.userId}
              value={participant.userId}
              className="bg-[#1a1d23] text-white"
            >
              Send to {capitalizeName(participant.username)}
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
      </div>

      {/* Input row */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="chat-file-input"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80 transition-colors hover:bg-white/10"
          aria-label="Attach file"
        >
          <Paperclip size={16} />
        </label>

        <input
          ref={fileInputRef}
          id="chat-file-input"
          type="file"
          multiple
          className="hidden"
          onChange={handleFileInputChange}
        />

        <Input
          placeholder="Send a message"
          value={chatMessage}
          onChange={(e) => setChatMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          className="h-10 flex-1 rounded-full border-white/10 bg-white/5 text-white placeholder:text-white/40 focus-visible:ring-blue-500/40"
        />

        <Button
          size="icon"
          onClick={() => void handleSend()}
          disabled={uploading || (!chatMessage.trim() && files.length === 0)}
          className="h-10 w-10 shrink-0 rounded-full bg-blue-500 text-white hover:bg-blue-500/90 disabled:opacity-40"
          aria-label="Send"
        >
          {uploading ? (
            <Loader className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
