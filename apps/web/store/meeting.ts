import { create } from "zustand";
import { Actions, State } from "./types/meeting";
import { devtools } from "zustand/middleware";

export const useMeeting = create<State & Actions>()(
  devtools((set) => ({
    currentParticipant: null,
    otherParticipants: [],
    leftParticipants: [],
    newlyJoinedParticipant: null,
    joiningParticipants: [],
    leftParticipant: null,
    localParticipantSettings: {},
    activePanel: "none",
    isEnded: false,
    pinnedId: null,

    setCurrentParticipant: (currentParticipant) => set({ currentParticipant }),

    setHost: (host) => set({ currentParticipant: host }),

    setOtherParticipants: (otherParticipants) =>
      set((state) => {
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
      }),

    resetOtherParticipants: () => set({ otherParticipants: [] }),

    addNewParticipant: (newParticipant) =>
      set((state) => ({
        otherParticipants: [...state.otherParticipants, newParticipant],
      })),

    removeLeftParticipant: (leftParticipantId) =>
      set((state) => {
        return {
          otherParticipants: state.otherParticipants.filter(
            (participant) => participant.userId !== leftParticipantId,
          ),
        };
      }),

    setLeftParticipant: (leftParticipant) => {
      if (!leftParticipant) return;

      set({ leftParticipant });
      set((state) => ({
        leftParticipants: [...state.leftParticipants, leftParticipant],
      }));
    },

    setNewlyJoinedParticipant: (newlyJoinedParticipant) =>
      set({ newlyJoinedParticipant }),

    setJoiningParticipants: (joiningParticipant) => {
      set((state) => ({
        joiningParticipants: [...state.joiningParticipants, joiningParticipant],
      }));
    },

    removeJoiningParticipant: (id) =>
      set((state) => ({
        joiningParticipants: state.joiningParticipants.filter(
          (participant) => participant.userId !== id,
        ),
      })),

    resetJoiningParticipants: () => set({ joiningParticipants: [] }),

    setActivePanel: (activePanel) => set({ activePanel }),

    setLocalParticipantSettings: (participantId, settings) =>
      set((state) => ({
        localParticipantSettings: {
          ...state.localParticipantSettings,

          [participantId]: {
            ...state.localParticipantSettings[participantId],
            ...settings,
          },
        },
      })),

    setOtherParticipantHandRaise: (handRaised, handRaiserId) =>
      set((state) => ({
        otherParticipants: state.otherParticipants.map((participant) =>
          participant.userId === handRaiserId
            ? { ...participant, handRaised }
            : participant,
        ),
      })),

    setOtherParticipantRemoteMediaOn: ({
      micOn,
      cameraOn,
      participantId,
      meetingId,
    }) =>
      set((state) => ({
        otherParticipants: state.otherParticipants.map((participant) =>
          participant.userId === participantId
            ? { ...participant, micOn, cameraOn }
            : participant,
        ),
      })),

    setCurrentParticipantCamera: (cameraOn) =>
      set((state) => {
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
      }),

    setCurrentParticipantMic: (micOn) =>
      set((state) => {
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
      }),

    setCurrentParticipantHandRaise: (handRaised) =>
      set((state) =>
        state.currentParticipant
          ? {
              currentParticipant: {
                ...state.currentParticipant,
                handRaised,
              },
            }
          : {},
      ),

    setIsEnded: (isEnded) => set({ isEnded }),

    setPinnedId: (pinnedId) => set({ pinnedId }),

    resetMeeting: () => {
      set({
        currentParticipant: null,
        otherParticipants: [],
        leftParticipants: [],
        newlyJoinedParticipant: null,
        joiningParticipants: [],
        leftParticipant: null,
        localParticipantSettings: {},
        activePanel: "none",
        isEnded: false,
        pinnedId: null,
      });
    },
  })),
);
