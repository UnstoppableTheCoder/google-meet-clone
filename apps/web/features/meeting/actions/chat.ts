"use server";

import { prisma } from "@repo/db";
import { ChatPayload } from "@repo/types";

export async function saveChatToDB(chatPayload: ChatPayload) {
  const { files, ...messageData } = chatPayload;

  console.log({ files, messageData });
  try {
    await prisma.chatMessage.create({
      data: {
        ...messageData,

        files: {
          create: chatPayload.files,
        },
      },
    });

    return {
      success: true,
      message: "Saved chat to db successfully",
    };
  } catch (error) {
    console.error("Failed to save chat to db:", error);

    return {
      success: false,
      message: "Failed to save chat to db",
    };
  }
}

export async function getChats(meetingId: string, userId: string) {
  try {
    const chats = await prisma.chatMessage.findMany({
      where: {
        meetingId,
        OR: [
          {
            senderId: userId,
          },
          {
            sendTo: "everyone",
          },
          {
            sendTo: userId,
          },
        ],
      },

      include: {
        files: true,
      },

      orderBy: {
        createdAt: "asc",
      },
    });

    console.log({ chats });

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
