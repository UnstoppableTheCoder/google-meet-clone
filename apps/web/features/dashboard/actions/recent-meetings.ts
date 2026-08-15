"use server";

import { prisma } from "@repo/db";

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
