"use server";

import { prisma } from "@repo/db";

interface MeetingPayloadType {
  userId: string;
  isHost: boolean;
  meetingId: string;
  meetingTitle: string;
  startTime: Date | null;
  endTime: Date | null;
}

export const saveMeetingHistory = async (
  meetingPayload: MeetingPayloadType,
) => {
  try {
    const { meetingId } = meetingPayload;

    const meeting = await prisma.meeting.findUnique({
      where: {
        meetingId,
      },
    });

    if (meeting) {
      console.log("Meeting info is already saved in db");
      return;
    }

    await prisma.meeting.create({
      data: meetingPayload,
    });

    console.log("Successfully saved start meeting info");
  } catch (error) {
    console.error("Failed to save start meeting info:", error);
  }
};
