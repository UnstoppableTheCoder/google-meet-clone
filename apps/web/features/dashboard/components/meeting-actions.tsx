"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ArrowRight, Link2, Keyboard, Loader2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { authClient } from "@/lib/auth-client";
import { createMeeting, joinMeeting } from "@/features/meeting/actions/meeting";
import { motion } from "framer-motion";
import JoinMeeting from "@/features/shared/join-meeting";

export default function MeetingActions() {
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  const router = useRouter();
  const { data: session } = authClient.useSession();

  const user = session?.user;

  const ensureAuthenticated = (): string | null => {
    const userId = user?.id;

    if (!userId) {
      toast.error("Please sign in to continue");
      router.push("/sign-in");
      return null;
    }

    return userId;
  };

  const handleCreateMeeting = async () => {
    if (joining) return;

    const userId = ensureAuthenticated();
    if (!userId) return;

    setCreating(true);

    try {
      const result = await createMeeting({
        title: "Meet",
        hostId: userId,
        startTime: new Date(),
      });

      if (!result.success || !result.meeting) {
        toast.error(result.message || "Could not create meeting");
        return;
      }

      router.push(`/meeting/${result.meeting.id}`);
    } catch (error) {
      console.error("Create meeting error:", error);
      toast.error("Could not create meeting, please try again");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="w-full" data-testid="join-meeting-row">
      <div className="flex flex-col items-center gap-3 md:flex-row md:items-center">
        {/* Primary CTA */}
        <Button
          onClick={handleCreateMeeting}
          disabled={joining}
          aria-busy={creating}
          aria-label={creating ? "Creating meeting" : "Start a new meeting"}
          data-testid="new-meeting-btn"
          className="group inline-flex h-13 items-center justify-center gap-2 rounded-full bg-blue-500 px-5 text-sm font-medium text-white shadow-none transition-colors hover:bg-blue-500/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {creating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating…
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New meeting
            </>
          )}
        </Button>

        {/* Divider on desktop */}
        <span
          className="hidden text-[11px] uppercase tracking-wider text-white/40 md:inline"
          aria-hidden="true"
        >
          or
        </span>

        {/* Join row */}
        <JoinMeeting joining={joining} setJoining={setJoining} />
      </div>
    </div>
  );
}
