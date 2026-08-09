import { useState, useEffect } from "react";
import { useMeeting } from "@/store/meeting";
import { useRouter } from "next/navigation";
import { useChat } from "@/store/chat";
import { useMeetingMedia } from "@/store/meeting-media";
import { getWSConnection } from "@/lib/socket-manager";
import { labels, types } from "@repo/constants";
import { saveEndMeetingHistory } from "@/actions/meeting.action";
import { PhoneOff, AlertTriangle, ArrowLeft } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { removeChatsAndFiles } from "../../actions/video";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type View = "default" | "confirm-end-all";

export default function EndMeetingModal({ open, onOpenChange }: Props) {
  const router = useRouter();

  // All hooks first — never conditionally
  const currentParticipant = useMeeting((state) => state.currentParticipant);
  const otherParticipants = useMeeting((state) => state.otherParticipants);
  const resetMeeting = useMeeting((state) => state.resetMeeting);
  const resetMeetingMedia = useMeetingMedia((state) => state.resetMeetingMedia);
  const resetChat = useChat((state) => state.resetChat);
  const chats = useChat((state) => state.chats);

  const [view, setView] = useState<View>("default");
  const [isProcessing, setIsProcessing] = useState(false);

  // Reset the internal view whenever the modal closes so it opens fresh next time
  useEffect(() => {
    if (!open) {
      setView("default");
      setIsProcessing(false);
    }
  }, [open]);

  if (!currentParticipant) return null;

  const fileNames = chats.flatMap((chat) => chat.files.map((f) => f.fileName));

  const handleLeaveMeeting = async () => {
    const ws = getWSConnection();
    ws?.send(
      JSON.stringify({
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.LEAVE_MEETING,
          payload: { leftParticipant: currentParticipant },
        },
      }),
    );

    if (otherParticipants.length === 0) {
      await handleEndMeeting();
      return;
    }

    router.push("/dashboard");

    await saveEndMeetingHistory(
      currentParticipant.id,
      currentParticipant.isHost,
      currentParticipant.meetingId,
    );
    resetMeeting();
    resetMeetingMedia();
    resetChat();
  };

  // This is the actual end-for-everyone action — only runs after confirmation
  const handleEndMeeting = async () => {
    setIsProcessing(true);
    const ws = getWSConnection();
    ws?.send(
      JSON.stringify({
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.END_MEETING,
          payload: { participant: currentParticipant },
        },
      }),
    );

    router.push("/dashboard");
    await removeChatsAndFiles(currentParticipant.meetingId, fileNames);
    await saveEndMeetingHistory(
      currentParticipant.id,
      currentParticipant.isHost,
      currentParticipant.meetingId,
    );
    resetMeeting();
    resetMeetingMedia();
    resetChat();
  };

  // Clicking "End for everyone" now just switches the view — no redirect yet
  const handleRequestEndForAll = () => {
    setView("confirm-end-all");
  };

  const handleBackToDefault = () => {
    setView("default");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="end-meeting-modal"
        className={[
          "w-[calc(100vw-2rem)] max-w-md sm:max-w-lg p-0 overflow-hidden",
          "rounded-2xl border border-white/10",
          "bg-[#111317]/95 backdrop-blur-xl",
          "shadow-2xl shadow-black/40",
          "text-white",
        ].join(" ")}
      >
        {view === "default" && (
          <div className="p-6 sm:p-8">
            {/* Icon tile */}
            <div
              aria-hidden="true"
              className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 border border-red-400/30"
            >
              <PhoneOff className="h-6 w-6 text-red-400" />
            </div>

            <div className="space-y-2 text-center">
              <DialogTitle className="text-xl font-semibold leading-tight text-white">
                Leave meeting?
              </DialogTitle>

              <DialogDescription className="text-sm leading-relaxed text-white/70">
                <span className="text-white/90 font-medium">
                  {currentParticipant.username}
                </span>
                , are you sure you want to leave this meeting?
                {currentParticipant.isHost && (
                  <span className="mt-2 block text-white/60">
                    As the host, you can leave the meeting or end it for
                    everyone.
                  </span>
                )}
              </DialogDescription>
            </div>

            {/* Actions — wraps if too wide, stacks on mobile */}
            <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              <DialogClose asChild>
                <Button
                  data-testid="end-meeting-cancel"
                  variant="ghost"
                  aria-label="Cancel and stay in meeting"
                  className="h-10 rounded-full px-4 text-sm font-medium bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/40"
                >
                  Cancel
                </Button>
              </DialogClose>

              <Button
                data-testid="end-meeting-leave"
                onClick={handleLeaveMeeting}
                aria-label="Leave meeting"
                className="h-10 rounded-full px-4 text-sm font-medium bg-white/10 border border-white/10 text-white hover:bg-white/[0.14] transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                Leave meeting
              </Button>

              {currentParticipant.isHost && (
                <Button
                  data-testid="end-meeting-end-all"
                  onClick={handleRequestEndForAll}
                  aria-label="End meeting for everyone"
                  className="h-10 rounded-full px-4 text-sm font-medium bg-red-500 text-white hover:bg-red-500/90 transition-colors focus-visible:ring-2 focus-visible:ring-red-500/40 shadow-sm shadow-red-500/20"
                >
                  End for everyone
                </Button>
              )}
            </div>
          </div>
        )}

        {view === "confirm-end-all" && (
          <div className="p-6 sm:p-8">
            {/* Warning icon tile */}
            <div
              aria-hidden="true"
              className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 border border-red-400/30"
            >
              <AlertTriangle className="h-6 w-6 text-red-400" />
            </div>

            <div className="space-y-2 text-center">
              <DialogTitle className="text-xl font-semibold leading-tight text-white">
                End meeting for everyone?
              </DialogTitle>

              <DialogDescription className="text-sm leading-relaxed text-white/70">
                This will disconnect{" "}
                <span className="text-white/90 font-medium">
                  all {otherParticipants.length + 1} participants
                </span>{" "}
                and permanently remove the meeting&apos;s chats and shared
                files.
                <span className="mt-2 block text-white/60">
                  This action cannot be undone.
                </span>
              </DialogDescription>
            </div>

            {/* Confirmation actions */}
            <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              <Button
                data-testid="end-meeting-back"
                variant="ghost"
                onClick={handleBackToDefault}
                disabled={isProcessing}
                aria-label="Go back"
                className="h-10 rounded-full px-4 text-sm font-medium bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>

              <DialogClose asChild>
                <Button
                  data-testid="end-meeting-confirm-cancel"
                  variant="ghost"
                  disabled={isProcessing}
                  aria-label="Cancel"
                  className="h-10 rounded-full px-4 text-sm font-medium bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/40"
                >
                  Cancel
                </Button>
              </DialogClose>

              <Button
                data-testid="end-meeting-confirm-end-all"
                onClick={handleEndMeeting}
                disabled={isProcessing}
                aria-label="Confirm end meeting for everyone"
                className="h-10 rounded-full px-4 text-sm font-medium bg-red-500 text-white hover:bg-red-500/90 transition-colors focus-visible:ring-2 focus-visible:ring-red-500/40 shadow-sm shadow-red-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isProcessing ? "Ending..." : "Yes, end for everyone"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
