import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { Actions, State } from "./types/meeting-media";

export const useMeetingMedia = create<State & Actions>()(
  devtools(
    (set) => ({
      localStream: null,
      screenStream: null,
      reactions: [],
      recordingStartedAt: null,
      screenShare: false,
      isRecording: false,
      remoteStreamVersion: 0,

      // Speaking status of each participant
      participantSpeaking: {},

      setLocalStream: (stream) =>
        set({ localStream: stream }, false, "/meeting-media/localStream"),

      setScreenStream: (stream) =>
        set({ screenStream: stream }, false, "/meeting-media/screenStream"),

      setScreenShare: (newState) =>
        set({ screenShare: newState }, false, "/meeting-media/screenShare"),

      setRecording: (on) =>
        set(
          (state) => ({
            isRecording: on,
            recordingStartedAt: on
              ? (state.recordingStartedAt ?? Date.now())
              : null,
          }),
          false,
          "/meeting-media/setRecording",
        ),

      setRemoteStreamVersion: () =>
        set(
          (state) => ({
            remoteStreamVersion: state.remoteStreamVersion + 1,
          }),
          false,
          "/meeting-media/remoteStreamVersion",
        ),

      setReaction: (id, emoji, left) =>
        set(
          (state) => ({
            reactions: [...state.reactions, { id, emoji, left }],
          }),
          false,
          "/meeting-media/setReaction",
        ),

      removeReaction: (id) =>
        set(
          (state) => ({
            reactions: state.reactions.filter((r) => r.id !== id),
          }),
          false,
          "/meeting-media/removeReaction",
        ),

      // Update participant speaking status
      setParticipantSpeaking: (userId, isSpeaking) =>
        set(
          (state) => {
            // Avoid unnecessary state updates
            if (state.participantSpeaking[userId] === isSpeaking) {
              return state;
            }

            return {
              participantSpeaking: {
                ...state.participantSpeaking,
                [userId]: isSpeaking,
              },
            };
          },
          false,
          "/meeting-media/setParticipantSpeaking",
        ),

      removeParticipantSpeaking: (userId) =>
        set(
          (state) => {
            const { [userId]: removed, ...remaining } =
              state.participantSpeaking;

            return {
              participantSpeaking: remaining,
            };
          },
          false,
          "/meeting-media/removeParticipantSpeaking",
        ),

      resetMeetingMedia: () =>
        set(
          {
            localStream: null,
            screenStream: null,
            screenShare: false,
            isRecording: false,
            recordingStartedAt: null,
            remoteStreamVersion: 0,
            participantSpeaking: {},
            reactions: [],
          },
          false,
          "/meeting-media/reset",
        ),
    }),
    {
      name: "MeetingMediaStore",
    },
  ),
);
