// export interface Connections {
//   [connectionId: string]: WebSocket;
// }

import type { Participant } from "@repo/types";
import type WebSocket from "ws";

export type Connections = Record<string, WebSocket>;

type MeetingParticipant = Participant & { isConnected: boolean };

export interface Meeting {
  meetingId: string;
  host: MeetingParticipant | null;
  participants: MeetingParticipant[];
}

// export interface Meetings {
//   [meetingId: string]: Meeting;
// }

export type Meetings = Record<string, Meeting>;
