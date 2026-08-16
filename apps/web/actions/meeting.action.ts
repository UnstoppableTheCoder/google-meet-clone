"use server";

import { prisma } from "@repo/db";

export const saveEndMeetingHistory = async (
  userId: string,
  isHost: boolean,
  meetingId: string,
) => {
  try {
    await prisma.meeting.update({
      where: {
        userId,
        id: meetingId,
      },
      data: {
        isHost,
        endTime: new Date(),
      },
    });

    console.log("Successfully saved end meeting info");
  } catch (error) {
    console.error("Failed to save end meeting info:", error);
  }
};

export const deleteMeetingHistory = async (
  userId: string,
  meetingId: string,
) => {
  try {
    await prisma.meeting.delete({
      where: {
        userId,
        id: meetingId,
      },
    });

    console.log("Meeting history deleted successfully");
  } catch (error) {
    console.error("Error deleting meeting history:", error);
  }
};
