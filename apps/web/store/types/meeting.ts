import {
  Participant,
  MediaOnPayload,
  ActivePanel,
  LocalParticipantSettings,
} from "@repo/types";

export interface State {
  currentParticipant: Participant | null;
  otherParticipants: Participant[];

  newlyJoinedParticipant: Participant | null;
  joiningParticipants: Participant[];

  leftParticipant: Participant | null;
  leftParticipants: Participant[];

  reconnectedParticipant: Participant | null;
  disconnectedParticipant: Participant | null;
  disconnectedParticipants: Participant[];

  // Local-only settings, indexed by participant ID
  localParticipantSettings: Record<string, LocalParticipantSettings>;

  activePanel: ActivePanel;
  isEnded: boolean;
  pinnedId: string | null;
}

export interface Actions {
  setCurrentParticipant: (participant: Participant | null) => void;
  setHost: (participant: Participant | null) => void;

  setOtherParticipants: (participants: Participant[]) => void;
  resetOtherParticipants: () => void;
  addNewParticipant: (participant: Participant) => void;

  setLeftParticipant: (participant: Participant | null) => void;

  setReconnectedParticipant: (participant: Participant | null) => void;
  setDisconnectedParticipant: (participant: Participant | null) => void;

  setNewlyJoinedParticipant: (participant: Participant | null) => void;
  setJoiningParticipants: (participant: Participant) => void;
  removeJoiningParticipant: (id: string) => void;
  resetJoiningParticipants: () => void;

  setActivePanel: (panel: ActivePanel) => void;

  setLocalParticipantSettings: (
    participantId: string,
    settings: Partial<LocalParticipantSettings>,
  ) => void;

  setOtherParticipantHandRaise: (
    handRaised: boolean,
    handRaiserId: string,
  ) => void;

  setOtherParticipantRemoteMediaOn: (payload: MediaOnPayload) => void;

  setCurrentParticipantCamera: (cameraOn: boolean) => void;
  setCurrentParticipantMic: (micOn: boolean) => void;
  setCurrentParticipantHandRaise: (handRaised: boolean) => void;

  setIsEnded: (isEnded: boolean) => void;
  setPinnedId: (pinnedId: string | null) => void;

  resetMeeting: () => void;
}
