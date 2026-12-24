"use server";

import { prisma } from "@repo/db";

interface MeetingPayloadType {
  title: string;
  hostId: string;
}

export const getRecentMeetings = async (userId: string) => {
  try {
    const meetingParticipants = await prisma.meetingParticipant.findMany({
      where: {
        userId
      },
      include: {
        meeting: true
      },
      orderBy: {
        leftAt: "desc",
      },
    });

    const meetingsHistory = meetingParticipants.map(participant => {
      return {
        id: participant.id, // Unique ID
        meetingId: participant.meetingId,
        meetingTitle: participant.meeting.title,
        joinedAt: participant.joinedAt,
        leftAt: participant.leftAt
      }
    })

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

export const getMeeting = async (meetingId: string) => {
  try {
    const meeting = await prisma.meeting.findUnique({
      where: {
        id: meetingId,
      },
      include: {
        participants: true,
        chatMessages: true,
      },
    });

    if (!meeting) {
      return {
        success: false,
        message: "Meeting not found",
        meeting: null,
      };
    }

    return {
      success: true,
      message: "Fetched meeting info successfully",
      meeting,
    };
  } catch (error) {
    console.error("Failed to get meeting info:", error);

    return {
      success: false,
      message: "Failed to fetch meeting info",
      meeting: null,
    };
  }
};

export const createMeeting = async (meetingPayload: MeetingPayloadType) => {
  try {
    const meeting = await prisma.meeting.create({
      data: meetingPayload,
    });

    const participant = await prisma.meetingParticipant.create({
      data: {
        meetingId: meeting.id,
        userId: meeting.hostId,
        joinedAt: new Date(),
      },
    });

    return {
      success: true,
      message: "Meeting created successfully",
      meeting,
      participant,
    };
  } catch (error) {
    console.error("Failed to create meeting:", error);

    return {
      success: false,
      message: "Failed to create meeting",
      meeting: null,
      participant: null,
    };
  }
};

export const joinMeeting = async (userId: string, meetingId: string) => {
  try {
    // Find the meeting
    const meeting = await prisma.meeting.findUnique({
      where: {
        id: meetingId,
      },
    });

    if (!meeting) {
      return {
        success: false,
        message: "Meeting not found",
        meeting: null,
        participant: null,
      };
    }

    // Check if user is already a participant
    const existingParticipant = await prisma.meetingParticipant.findUnique({
      where: {
        meetingId_userId: {
          meetingId: meeting.id,
          userId,
        },
      },
    });

    let participant;

    if (existingParticipant) {
      // User is rejoining the meeting
      participant = await prisma.meetingParticipant.update({
        where: {
          id: existingParticipant.id,
        },
        data: {
          joinedAt: new Date(),
          leftAt: null,
        },
      });
    } else {
      // First time joining this meeting
      participant = await prisma.meetingParticipant.create({
        data: {
          meetingId: meeting.id,
          userId,
          joinedAt: new Date(),
        },
      });
    }

    return {
      success: true,
      message: "Joined meeting successfully",
      meeting,
      participant,
    };
  } catch (error) {
    console.error("Failed to join meeting:", error);

    return {
      success: false,
      message: "Failed to join meeting",
      meeting: null,
      participant: null,
    };
  }
};

export const saveEndMeeting = async (userId: string, meetingId: string) => {
  try {
    const participant = await prisma.meetingParticipant.update({
      where: {
        meetingId_userId: {
          meetingId,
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

export const getMeetingsStatus = async (userId: string) => {
  try {
    const meetingParticipants = await prisma.meetingParticipant.findMany({
      where: {
        userId
      },
      include: {
        meeting: true
      }
    });

    const meetingsInfo = {
      hostedMeetings: 0,
      joinedMeetings: 0,
      totalSpentTimeInSec: 0,
    };

    meetingParticipants.forEach((participant) => {
      if (participant.joinedAt && participant.leftAt) {
        const timeSpentInSec =
          (participant.leftAt.getTime() - participant.joinedAt.getTime()) / 1000;

        meetingsInfo.totalSpentTimeInSec += timeSpentInSec;
      }

      if (participant.meeting.hostId === userId) {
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
