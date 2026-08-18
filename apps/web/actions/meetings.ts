"use server";

import { prisma } from "@repo/db";

export const saveEndMeeting = async (userId: string, meetingId: string) => {
  try {
    const meeting = await prisma.meeting.findUnique({
      where: {
        meetingId,
      },
      select: {
        id: true,
      },
    });

    if (!meeting) {
      return {
        success: false,
        message: "Meeting not found",
      };
    }

    const participant = await prisma.meetingParticipant.update({
      where: {
        meetingId_userId: {
          meetingId: meeting.id,
          userId,
        },
      },
      data: {
        leftAt: new Date(),
      },
    });

    return {
      success: true,
      message: "Meeting end information saved successfully",
      participant,
    };
  } catch (error) {
    console.error("Failed to save end meeting info:", error);

    return {
      success: false,
      message: "Failed to save end meeting info",
      participant: null,
    };
  }
};

export const deleteMeetingParticipant = async (
  userId: string,
  meetingId: string,
) => {
  try {
    const meeting = await prisma.meeting.findUnique({
      where: {
        meetingId,
      },
      select: {
        id: true,
      },
    });

    if (!meeting) {
      return {
        success: false,
        message: "Meeting not found",
      };
    }

    await prisma.meetingParticipant.delete({
      where: {
        meetingId_userId: {
          meetingId: meeting.id,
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
