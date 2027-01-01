import { AnimatePresence, motion } from "framer-motion";
import { CloudCog, MonitorUp } from "lucide-react";
import ParticipantTile from "./participant-tile";
import { useMeeting } from "@/store/meeting";
import { useMeetingMedia } from "@/store/meeting-media";
import { useEffect } from "react";
import { createLocalStream } from "@/lib/meeting/media-manager";
import { Participant } from "@repo/types";
import { getRemoteStream } from "@/lib/meeting/peer-manager";

function gridColsForCount(count: number) {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  if (count <= 4) return "grid-cols-2";
  if (count <= 6) return "grid-cols-3";
  if (count <= 9) return "grid-cols-3";
  if (count <= 12) return "grid-cols-4";
  if (count <= 16) return "grid-cols-4";
  return "grid-cols-5";
}
function gridRowsForCount(count: number) {
  if (count <= 1) return "grid-rows-1";
  if (count === 2) return "grid-rows-1";
  if (count <= 4) return "grid-rows-2";
  if (count <= 6) return "grid-rows-2";
  if (count <= 9) return "grid-rows-3";
  if (count <= 12) return "grid-rows-3";
  if (count <= 16) return "grid-rows-4";
  return "grid-rows-4";
}

export default function VideoGrid({
  participants,
  pinned,
  videoRefs,
  registerVideoRef,
  unregisterVideoRef,
}: any) {
  const currentParticipantId = useMeeting(
    (state) => state.currentParticipant?.userId ?? null,
  );
  const otherParticipantIds = useMeeting((state) =>
    state.otherParticipants.map((p) => p.userId).join("|"),
  );
  const pinnedId = pinned?.id ?? null;

  const localStream = useMeetingMedia((s) => s.localStream);
  const screenStream = useMeetingMedia((s) => s.screenStream);
  const screenShare = useMeetingMedia((s) => s.screenShare);
  const remoteStreamVersion = useMeetingMedia((s) => s.remoteStreamVersion);

  // Create the local stream once
  // useEffect(() => {
  //   createLocalStream();
  // }, []);

  // Assign local camera or screen-share stream
  useEffect(() => {
    // console.log("LOcal stream: -------------> ");
    if (!currentParticipantId) return;

    const elements = videoRefs.current[currentParticipantId];
    if (!elements) return;

    const stream = screenShare && screenStream ? screenStream : localStream;

    if (!stream) return;

    elements.forEach((video: HTMLVideoElement) => {
      video.muted = true;

      // Avoid reassigning the same stream.
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
    });
  }, [currentParticipantId, localStream, screenStream, screenShare, pinnedId]);

  // Remote Streams assignments
  useEffect(() => {
    // console.log("REMOTE strema: ------> ");
    const participantIds = otherParticipantIds
      ? otherParticipantIds.split("|")
      : [];

    participantIds.forEach((participantId) => {
      const elements = videoRefs.current[participantId];
      const remoteStream = getRemoteStream(participantId);
      // console.log("remoteStream: ", remoteStream);

      if (!remoteStream || !elements) return;

      elements.forEach((video: HTMLVideoElement) => {
        video.muted = false;

        if (video.srcObject !== remoteStream) {
          video.srcObject = remoteStream;
        }
      });
    });
  }, [otherParticipantIds, remoteStreamVersion, pinnedId]);

  if (pinned) {
    const others = participants.filter((p: any) => p.userId !== pinned.id);

    return (
      <div
        data-testid="video-area-pinned"
        className="flex-1 min-h-0 p-3 md:p-5 flex flex-col md:flex-row gap-3"
      >
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="relative flex-1 min-h-0"
        >
          <ParticipantTile
            participant={pinned}
            pinned
            size="lg"
            showControlsOnHover={false}
            registerVideoRef={registerVideoRef}
            unregisterVideoRef={unregisterVideoRef}
          />

          {screenShare && (
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 text-xs bg-primary/90 text-primary-foreground px-2.5 py-1 rounded-full shadow">
              <MonitorUp className="w-3.5 h-3.5" /> Presenting
            </div>
          )}
        </motion.div>

        <div
          data-testid="pinned-sidebar"
          className="flex md:flex-col gap-3 md:w-56 lg:w-64 overflow-x-auto md:overflow-y-auto md:max-h-full no-scrollbar shrink-0"
        >
          <AnimatePresence>
            {others.slice(0, 8).map((p: any) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                className="aspect-video w-56 md:w-full shrink-0"
              >
                <ParticipantTile
                  participant={p}
                  size="md"
                  registerVideoRef={registerVideoRef}
                  unregisterVideoRef={unregisterVideoRef}
                />
              </motion.div>
            ))}
          </AnimatePresence>

          {others.length > 8 && (
            <div className="aspect-video w-56 md:w-full shrink-0 rounded-2xl bg-secondary/50 flex items-center justify-center text-sm text-muted-foreground font-medium">
              +{others.length - 8} more
            </div>
          )}
        </div>
      </div>
    );
  }

  const count = participants.length;
  const cols = gridColsForCount(count);
  const rows = gridRowsForCount(count);

  return (
    <div
      data-testid="video-area-grid"
      className="flex-1 min-h-0 p-3 md:p-5 relative"
    >
      {screenShare && (
        <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-1.5 text-xs bg-primary/90 text-primary-foreground px-2.5 py-1 rounded-full shadow">
          <MonitorUp className="w-3.5 h-3.5" /> You are presenting
        </div>
      )}

      <motion.div
        layout
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className={`grid gap-2 md:gap-3 h-full w-full ${cols} ${rows}`}
      >
        <AnimatePresence>
          {participants.map((p: any) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 280, damping: 30 }}
              className="min-h-0 min-w-0"
            >
              <ParticipantTile
                participant={p}
                size={count > 9 ? "sm" : "md"}
                registerVideoRef={registerVideoRef}
                unregisterVideoRef={unregisterVideoRef}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
