"use server";

import { prisma } from "@repo/db";

interface MeetingPayloadType {
  userId: string;
  isHost: boolean;
  meetingTitle: string;
  startTime: Date | null;
  endTime: Date | null;
}

export const getRecentMeetings = async (userId: string) => {
  try {
    const meetingsHistory = await prisma.meeting.findMany({
      where: {
        userId,
      },
      orderBy: {
        endTime: "desc",
      },
    });

    return {
      success: true,
      message: "Meetings History fetched successfully",
      meetingsHistory,
    };
  } catch (error) {
    console.error("Error fetching the Meetings History:", error);

    return {
      success: false,
      message: "Error fetching the Meetings History",
      meetingsHistory: [],
    };
  }
};

export const createMeeting = async (meetingPayload: MeetingPayloadType) => {
  try {
    const meeting = await prisma.meeting.create({
      data: meetingPayload,
    });

    console.log("Successfully saved start meeting info");

    return meeting;
  } catch (error) {
    console.error("Failed to save start meeting info:", error);
  }
};

export const getMeeting = async (meetingId: string) => {
  try {
    const meeting = await prisma.meeting.findFirst({
      where: {
        meetingId,
      },
    });

    return meeting;
  } catch (error) {
    console.log("Failed to get meeting info: ", error);
  }
};
