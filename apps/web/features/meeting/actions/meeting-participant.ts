"use server";

import { prisma } from "@repo/db";

export const getMeetingParticipant = async (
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

export const deleteMeetingParticipant = async (
  userId: string,
  meetingId: string,
) => {
  try {
    await prisma.meetingParticipant.delete({
      where: {
        meetingId_userId: {
          meetingId: meetingId,
          userId,
        },
      },
    });

    return {
      success: true,
      message: "Meeting participant deleted successfully",
    };
  } catch (error) {
    console.error("Error deleting meeting participant:", error);

    return {
      success: false,
      message: "Failed to delete meeting participant",
    };
  }
};
