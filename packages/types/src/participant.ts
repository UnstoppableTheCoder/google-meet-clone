export interface Participant {
  id: string;
  username: string;
  avatar: string;
  meetingId: string;
  meetingTitle: string;
  isHost: boolean;
  isSelf?: boolean;
  micOn: boolean;
  cameraOn: boolean;
  handRaised: boolean;
  hasJoinedMeeting?: boolean;
  speaking?: boolean;
  hue?: number;
  initials?: string;
  localSettings?: {
    micOn?: boolean;
    cameraOn?: boolean;
  };
}
