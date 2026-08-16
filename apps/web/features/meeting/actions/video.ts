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

export const getMeetingInfo = async (meetingId: string, userId: string) => {
  try {
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        userId,
      },
    });

    return {
      success: true,
      message: "Successfully fetched meeting info",
      meeting,
    };
  } catch (error) {
    console.error("Failed to fetch meeting info:", error);

    return {
      success: false,
      message: "Failed to fetch meeting info",
      meeting: null,
    };
  }
};
