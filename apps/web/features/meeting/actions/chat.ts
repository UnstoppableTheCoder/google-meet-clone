"use server";

import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { prisma } from "@repo/db";

import { s3 } from "@/lib/s3";
import { auth } from "@repo/auth";
import { ChatMessageType, MimeType } from "@repo/types";
import { headers } from "next/headers";

export interface ChatFilePayload {
  key: string;
  fileName: string;
  mimeType: MimeType | string;
  size: number;
}

export interface ChatMessagePayload {
  clientMessageId: string;
  type: ChatMessageType;
  senderId: string;
  recipientId: string | null;
  meetingId: string;
  message: string;
  files: ChatFilePayload[];
}

async function getAuthenticatedUser() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  return session.user;
}

export async function saveChatToDB(chatPayload: ChatMessagePayload) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return {
        success: false,
        message: "Unauthorized",
      };
    }

    // Make sure the sender is actually the authenticated user.
    if (chatPayload.senderId !== user.id) {
      return {
        success: false,
        message: "You cannot send a message as another user",
      };
    }

    // Make sure the user belongs to this meeting.
    const member = await prisma.meetingParticipant.findFirst({
      where: {
        meetingId: chatPayload.meetingId,
        userId: user.id,
      },
    });

    if (!member) {
      return {
        success: false,
        message: "You are not a participant of this meeting",
      };
    }

    const { files, ...messageData } = chatPayload;

    const message = await prisma.chatMessage.create({
      data: {
        ...messageData,

        files: {
          create: files,
        },
      },
    });

    return {
      success: true,
      message: "Saved chat to DB successfully",
      data: {
        messageId: message.id,
        clientMessageId: chatPayload.clientMessageId,
      },
    };
  } catch (error) {
    console.error("Failed to save chat to DB:", error);

    return {
      success: false,
      message: "Failed to save chat to DB",
    };
  }
}

export async function getChats(meetingId: string) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return {
        success: false,
        message: "Unauthorized",
        chats: [],
      };
    }

    // Verify that the user belongs to the meeting.
    const member = await prisma.meetingParticipant.findFirst({
      where: {
        meetingId,
        userId: user.id,
      },
    });

    if (!member) {
      return {
        success: false,
        message: "You are not a participant of this meeting",
        chats: [],
      };
    }

    const chats = await prisma.chatMessage.findMany({
      where: {
        meetingId,

        OR: [
          // Messages sent by me
          { senderId: user.id },

          // Private messages sent to me
          { recipientId: user.id },

          // Public messages
          { recipientId: null },
        ],
      },

      include: {
        files: true,
      },

      orderBy: {
        createdAt: "asc",
      },
    });

    return {
      success: true,
      message: "Chats fetched successfully",
      chats,
    };
  } catch (error) {
    console.error("Failed to fetch chats:", error);

    return {
      success: false,
      message: "Failed to fetch chats",
      chats: [],
    };
  }
}

export async function removeChatsAndFiles(meetingId: string) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return {
        success: false,
        message: "Unauthorized",
      };
    }

    // Verify that the user belongs to the meeting.
    const member = await prisma.meetingParticipant.findFirst({
      where: {
        meetingId,
        userId: user.id,
      },
    });

    if (!member) {
      return {
        success: false,
        message: "You are not a participant of this meeting",
      };
    }

    // Get the meeting and its host.
    const meeting = await prisma.meeting.findUnique({
      where: {
        id: meetingId,
      },
      select: {
        hostId: true,
      },
    });

    if (!meeting) {
      return {
        success: false,
        message: "Meeting not found",
      };
    }

    // Only the meeting host can delete all chats.
    if (meeting.hostId !== user.id) {
      return {
        success: false,
        message: "You are not authorized to delete meeting chats",
      };
    }

    // Get S3 keys before deleting ChatMessages.
    const files = await prisma.chatFile.findMany({
      where: {
        message: {
          meetingId,
        },
      },
      select: {
        key: true,
      },
    });

    // Delete messages.
    // ChatFile records are deleted automatically through
    // onDelete: Cascade.
    await prisma.chatMessage.deleteMany({
      where: {
        meetingId,
      },
    });

    // Delete files from S3.
    if (files.length > 0) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: process.env.AWS_BUCKET!,
          Delete: {
            Objects: files.map((file) => ({
              Key: file.key,
            })),
          },
        }),
      );
    }

    return {
      success: true,
      message: "Chats & files deleted successfully",
    };
  } catch (error) {
    console.error("Failed to delete chats & files:", error);

    return {
      success: false,
      message: "Failed to delete chats & files",
    };
  }
}
