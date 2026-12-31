import { useMeeting } from "@/store/meeting";
import { useMeetingMedia } from "@/store/meeting-media";
import { detectSpeaking } from "@/utils/detect-speaking";

let originalVideoTrack: MediaStreamTrack | null = null;
let localSpeakingDetector: (() => void) | undefined;
let localStreamPromise: Promise<MediaStream> | undefined;

export async function createLocalStream() {
  const { localStream, setLocalStream } = useMeetingMedia.getState();

  if (localStream) {
    return localStream;
  }

  if (localStreamPromise) return localStreamPromise;

  localStreamPromise = (async () => {
    const { currentParticipant } = useMeeting.getState();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });

    originalVideoTrack = stream.getVideoTracks()[0] ?? null;

    const micEnabled = currentParticipant?.micOn ?? false;
    const cameraEnabled = currentParticipant?.cameraOn ?? false;

    stream.getAudioTracks().forEach((track) => {
      track.enabled = micEnabled;
    });

    stream.getVideoTracks().forEach((track) => {
      track.enabled = cameraEnabled;
    });

    // Your existing Zustand updates
    setLocalStream(stream);

    // Speaking Detector
    localSpeakingDetector?.();

    localSpeakingDetector = detectSpeaking(
      new MediaStream(stream.getAudioTracks()),
      (isSpeaking) => {
        const { localStream } = useMeetingMedia.getState();

        const micEnabled = localStream
          ?.getAudioTracks()
          .some((track) => track.enabled);

        useMeetingMedia
          .getState()
          .setParticipantSpeaking("local", micEnabled ? isSpeaking : false);
      },
    );

    return stream;
  })();

  try {
    return await localStreamPromise;
  } finally {
    localStreamPromise = undefined;
  }
}

export async function createScreenStream() {
  try {
    const { setScreenStream } = useMeetingMedia.getState();

    const stream = await navigator.mediaDevices.getDisplayMedia({
      audio: true,
      video: true,
    });

    setScreenStream(stream);

    return stream;
  } catch (error) {
    console.error("Rejected screen sharing", error);
    return null;
  }
}

export function resetScreenStream() {
  const { screenStream, setScreenStream } = useMeetingMedia.getState();

  screenStream?.getTracks().forEach((track) => track.stop());

  setScreenStream(null);
}

export function getOriginalVideoTrack() {
  return originalVideoTrack;
}

export function toggleMic(micOn: boolean) {
  const { localStream } = useMeetingMedia.getState();

  localStream?.getAudioTracks().forEach((track) => {
    track.enabled = micOn;
  });

  if (!micOn) {
    useMeetingMedia.getState().setParticipantSpeaking("local", false);
  }
}

export function toggleCamera(cameraOn: boolean) {
  const { localStream } = useMeetingMedia.getState();

  localStream?.getVideoTracks().forEach((track) => {
    track.enabled = cameraOn;
  });
}

export function stopLocalStream() {
  const { localStream, setLocalStream } = useMeetingMedia.getState();

  // Stop speaking detection
  cleanupLocalSpeakingDetector();

  // Stop camera and microphone tracks
  localStream?.getTracks().forEach((track) => track.stop());

  // Clear local stream
  setLocalStream(null);
}

export function cleanupLocalSpeakingDetector() {
  localSpeakingDetector?.();
  localSpeakingDetector = undefined;

  useMeetingMedia.getState().setParticipantSpeaking("local", false);
}

export function cleanupMediaResources() {
  // Stop camera, microphone and speaking detection.
  stopLocalStream();

  // Stop screen-sharing tracks.
  resetScreenStream();

  // Clear original camera track reference.
  originalVideoTrack = null;
}
