import { create } from "zustand";
import { Actions, State } from "./types/meeting";
import { devtools } from "zustand/middleware";

export const useMeeting = create<State & Actions>()(
  devtools(
    (set) => ({
      currentParticipant: null,
      otherParticipants: [],
      newlyJoinedParticipant: null,
      leftParticipant: null,
      joiningParticipants: [],
      disconnectedParticipant: null,
      disconnectedParticipants: [],

      localParticipantSettings: {},
      activePanel: "none",
      isEnded: false,
      pinnedId: null,

      setCurrentParticipant: (currentParticipant) =>
        set({ currentParticipant }, false, "/meeting/setCurrentParticipant"),

      setHost: (host) =>
        set({ currentParticipant: host }, false, "/meeting/setHost"),

      setOtherParticipants: (otherParticipants) =>
        set(
          (state) => {
            const existingIds = new Set(
              state.otherParticipants.map((participant) => participant.userId),
            );

            return {
              otherParticipants: [
                ...state.otherParticipants,
                ...otherParticipants.filter(
                  (participant) => !existingIds.has(participant.userId),
                ),
              ],
            };
          },
          false,
          "/meeting/setOtherParticipants",
        ),

      resetOtherParticipants: () =>
        set(
          { otherParticipants: [] },
          false,
          "/meeting/resetOtherParticipants",
        ),

      addNewParticipant: (newParticipant) =>
        set(
          (state) => ({
            otherParticipants: [...state.otherParticipants, newParticipant],
          }),
          false,
          "/meeting/addNewParticipant",
        ),

      setLeftParticipant: (participant) => {
        if (!participant) return;

        set(
          (state) => ({
            otherParticipants: state.otherParticipants.filter(
              (p) => p.userId !== participant.userId,
            ),

            disconnectedParticipants: state.disconnectedParticipants.filter(
              (p) => p.userId !== participant.userId,
            ),

            leftParticipant: participant,
          }),
          false,
          "/meeting/setLeftParticipant",
        );
      },

      setConnectedParticipant: (participant) => {
        if (!participant) return;

        set(
          (state) => ({
            disconnectedParticipants: state.disconnectedParticipants.filter(
              (p) => p.userId !== participant.userId,
            ),

            otherParticipants: [
              ...state.otherParticipants.filter(
                (p) => p.userId !== participant.userId,
              ),
              participant,
            ],
          }),
          false,
          "/meeting/setConnectedParticipant",
        );
      },

      setDisconnectedParticipant: (participant) => {
        if (!participant) return;

        set(
          (state) => ({
            otherParticipants: state.otherParticipants.filter(
              (p) => p.userId !== participant.userId,
            ),

            disconnectedParticipants: [
              ...state.disconnectedParticipants.filter(
                (p) => p.userId !== participant.userId,
              ),
              participant,
            ],

            disconnectedParticipant: participant,
          }),
          false,
          "/meeting/setDisconnectedParticipant",
        );
      },

      setNewlyJoinedParticipant: (newlyJoinedParticipant) =>
        set(
          { newlyJoinedParticipant },
          false,
          "/meeting/setNewlyJoinedParticipant",
        ),

      setJoiningParticipants: (joiningParticipant) =>
        set(
          (state) => ({
            joiningParticipants: [
              ...state.joiningParticipants,
              joiningParticipant,
            ],
          }),
          false,
          "/meeting/setJoiningParticipants",
        ),

      removeJoiningParticipant: (id) =>
        set(
          (state) => ({
            joiningParticipants: state.joiningParticipants.filter(
              (participant) => participant.userId !== id,
            ),
          }),
          false,
          "/meeting/removeJoiningParticipant",
        ),

      resetJoiningParticipants: () =>
        set(
          { joiningParticipants: [] },
          false,
          "/meeting/resetJoiningParticipants",
        ),

      setActivePanel: (activePanel) =>
        set({ activePanel }, false, "/meeting/setActivePanel"),

      setLocalParticipantSettings: (participantId, settings) =>
        set(
          (state) => ({
            localParticipantSettings: {
              ...state.localParticipantSettings,
              [participantId]: {
                ...state.localParticipantSettings[participantId],
                ...settings,
              },
            },
          }),
          false,
          "/meeting/setLocalParticipantSettings",
        ),

      setOtherParticipantHandRaise: (handRaised, handRaiserId) =>
        set(
          (state) => ({
            otherParticipants: state.otherParticipants.map((participant) =>
              participant.userId === handRaiserId
                ? { ...participant, handRaised }
                : participant,
            ),
          }),
          false,
          "/meeting/setOtherParticipantHandRaise",
        ),

      setOtherParticipantRemoteMediaOn: ({
        micOn,
        cameraOn,
        participantId,
        meetingId,
      }) =>
        set(
          (state) => ({
            otherParticipants: state.otherParticipants.map((participant) =>
              participant.userId === participantId
                ? { ...participant, micOn, cameraOn }
                : participant,
            ),
          }),
          false,
          "/meeting/setOtherParticipantRemoteMediaOn",
        ),

      setCurrentParticipantCamera: (cameraOn) =>
        set(
          (state) => {
            const currentParticipant = state.currentParticipant;

            if (!currentParticipant) return {};

            return {
              currentParticipant: {
                ...currentParticipant,
                cameraOn,
              },

              localParticipantSettings: {
                ...state.localParticipantSettings,
                [currentParticipant.userId]: {
                  ...state.localParticipantSettings[currentParticipant.userId],
                  cameraOn,
                },
              },
            };
          },
          false,
          "/meeting/setCurrentParticipantCamera",
        ),

      setCurrentParticipantMic: (micOn) =>
        set(
          (state) => {
            const currentParticipant = state.currentParticipant;

            if (!currentParticipant) return {};

            return {
              currentParticipant: {
                ...currentParticipant,
                micOn,
              },

              localParticipantSettings: {
                ...state.localParticipantSettings,
                [currentParticipant.userId]: {
                  ...state.localParticipantSettings[currentParticipant.userId],
                  micOn,
                },
              },
            };
          },
          false,
          "/meeting/setCurrentParticipantMic",
        ),

      setCurrentParticipantHandRaise: (handRaised) =>
        set(
          (state) =>
            state.currentParticipant
              ? {
                  currentParticipant: {
                    ...state.currentParticipant,
                    handRaised,
                  },
                }
              : {},
          false,
          "/meeting/setCurrentParticipantHandRaise",
        ),

      setIsEnded: (isEnded) => set({ isEnded }, false, "/meeting/setIsEnded"),

      setPinnedId: (pinnedId) =>
        set({ pinnedId }, false, "/meeting/setPinnedId"),

      resetMeeting: () =>
        set(
          {
            currentParticipant: null,
            otherParticipants: [],
            newlyJoinedParticipant: null,
            leftParticipant: null,
            joiningParticipants: [],
            disconnectedParticipants: [],

            localParticipantSettings: {},
            activePanel: "none",
            isEnded: false,
            pinnedId: null,
          },
          false,
          "/meeting/reset",
        ),
    }),
    {
      name: "MeetingStore",
    },
  ),
);
