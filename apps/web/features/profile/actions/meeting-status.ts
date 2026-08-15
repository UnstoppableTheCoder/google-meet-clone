"use server";

import { prisma } from "@repo/db";

export const getMeetingsStatus = async (userId: string) => {
  try {
    const meetingsList = await prisma.meeting.findMany({
      where: {
        userId,
      },
      select: {
        isHost: true,
        startTime: true,
        endTime: true,
      },
    });

    const meetingsInfo = {
      hostedMeetings: 0,
      joinedMeetings: 0,
      totalSpentTimeInSec: 0,
    };

    meetingsList.forEach((meeting) => {
      if (meeting.startTime && meeting.endTime) {
        const timeSpentInSec =
          (meeting.endTime.getTime() - meeting.startTime.getTime()) / 1000;

        meetingsInfo.totalSpentTimeInSec += timeSpentInSec;
      }

      if (meeting.isHost) {
        meetingsInfo.hostedMeetings += 1;
      } else {
        meetingsInfo.joinedMeetings += 1;
      }
    });

    return {
      success: true,
      message: "Meetings info fetched successfully",
      meetingsInfo,
    };
  } catch (error) {
    console.error("Error fetching meetings info:", error);

    return {
      success: false,
      message: "Error fetching meetings info",
      meetingsInfo: {
        hostedMeetings: 0,
        joinedMeetings: 0,
        totalSpentTimeInSec: 0,
      },
    };
  }
};
