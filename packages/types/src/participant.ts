export interface Participant {
  userId: string;
  username: string;
  avatar: string;
  meetingId: string;
  meetingTitle: string;

  isHost: boolean;
  isSelf: boolean;

  // Actual Participant Media State
  micOn: boolean;
  cameraOn: boolean;

  handRaised: boolean;
  hasJoinedMeeting: boolean;
  speaking: boolean;

  hue?: number;
  initials?: string;
}

export interface LocalParticipantSettings {
  cameraOn?: boolean;
  micOn?: boolean;
}
