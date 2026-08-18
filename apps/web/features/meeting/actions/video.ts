"use server";

import { prisma } from "@repo/db";
import { s3 } from "@/lib/s3";
import { DeleteObjectsCommand } from "@aws-sdk/client-s3";

export const removeChatsAndFiles = async (
  meetingId: string,
  fileNames: string[],
) => {
  try {
    // Delete chat messages.
    // ChatFile records are automatically deleted because
    // ChatFile.message has onDelete: Cascade.
    await prisma.chatMessage.deleteMany({
      where: {
        meetingId,
      },
    });

    // Delete actual files from S3
    if (fileNames.length > 0) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: process.env.AWS_BUCKET,
          Delete: {
            Objects: fileNames.map((fileName) => ({
              Key: `uploads/${fileName}`,
            })),
          },
        }),
      );
    }

    console.log("Chats & Files deleted successfully");

    return {
      success: true,
      message: "Chats & Files deleted successfully",
    };
  } catch (error) {
    console.error("Failed to delete chats & files:", error);

    return {
      success: false,
      message: "Failed to delete chats & files",
    };
  }
};

export const getMeetingParticipantInfo = async (
  meetingId: string,
  userId: string,
) => {
  try {
    const participant = await prisma.meetingParticipant.findUnique({
      where: {
        meetingId_userId: {
          meetingId,
          userId,
        },
      },
    });

    console.log({ meetingId, userId });

    return {
      success: true,
      message: "Successfully fetched meeting info",
      participant,
    };
  } catch (error) {
    console.error("Failed to fetch meeting info:", error);

    return {
      success: false,
      message: "Failed to fetch meeting info",
      participant: null,
    };
  }
};
