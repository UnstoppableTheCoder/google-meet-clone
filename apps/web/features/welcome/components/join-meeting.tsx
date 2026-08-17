"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Keyboard, ArrowRight, Link2, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import {
  createMeeting,
  getMeeting,
} from "@/features/dashboard/actions/meeting";

/**
 * Extracts the meeting ID from either:
 *  - a raw ID: "ed2828cd49"
 *  - a full URL: "https://meetflow.app/meeting/ed2828cd49?foo=bar"
 *  - a path: "/meeting/ed2828cd49"
 * Returns null if it can't find anything that looks like a valid ID.
 */
const MEETING_ID_RE = /^[A-Za-z0-9_-]{4,}$/;

function extractMeetingId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  let candidate: string | null = null;

  // Try parsing as URL
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/meeting\/([^/?#]+)/i);
    if (match?.[1]) {
      candidate = match[1];
    } else {
      const segments = url.pathname.split("/").filter(Boolean);
      if (segments.length) candidate = segments[segments.length - 1] ?? null;
    }
  } catch {
    // Not a URL — check if it's a path-like string
    const pathMatch = value.match(/\/meeting\/([^/?#]+)/i);
    if (pathMatch?.[1]) candidate = pathMatch[1];
  }

  // Fallback: treat as raw ID
  if (!candidate) {
    candidate = value.replace(/^\/+/, "").split(/[/?#]/)[0] ?? null;
  }

  if (!candidate) return null;
  const cleaned = candidate.trim();
  return MEETING_ID_RE.test(cleaned) ? cleaned : null;
}

export default function JoinMeeting() {
  const [joinInput, setJoinInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const router = useRouter();

  const trimmed = joinInput.trim();
  const isUrl = /^https?:\/\//i.test(trimmed);
  const canJoin = trimmed.length > 0 && !joining;

  const { data: session } = authClient.useSession();
  const user = session?.user;

  const ensureAuthed = (): string | null => {
    if (!user?.id) {
      toast.error("Please sign in to continue");
      router.push("/sign-in");
      return null;
    }
    return user.id;
  };

  const handleJoinMeeting = async () => {
    const meetingId = extractMeetingId(joinInput);
    if (!meetingId) {
      setError("Enter a valid meeting code or link");
      return;
    }
    setError(null);

    const userId = ensureAuthed();
    if (!userId) return;

    setJoining(true);
    try {
      const meeting = await getMeeting(meetingId);
      if (!meeting) {
        setError("That meeting could not be found");
        return;
      }

      const savedMeeting = await createMeeting({
        userId,
        meetingTitle: meeting.meetingTitle,
        isHost: false,
        startTime: new Date(),
        endTime: null,
      });

      if (!savedMeeting) {
        setError("Could not join that meeting, please try again");
        return;
      }

      router.push(`/meeting/${savedMeeting.meetingId ?? meetingId}`);
    } catch (err) {
      console.error("Error joining the meeting:", err);
      toast.error("Error joining the meeting");
    } finally {
      setJoining(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleJoinMeeting();
    }
  };

  const hintId = "join-meeting-hint";

  return (
    <div className="w-full">
      <div
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1.5 pl-4 transition-colors focus-within:border-white/20"
        data-testid="join-meeting-container"
      >
        <div className="flex flex-1 items-center gap-2">
          {isUrl ? (
            <Link2
              className="h-4 w-4 shrink-0 text-blue-400"
              aria-hidden="true"
            />
          ) : (
            <Keyboard
              className="h-4 w-4 shrink-0 text-white/50"
              aria-hidden="true"
            />
          )}

          <input
            type="text"
            value={joinInput}
            onChange={(e) => {
              setJoinInput(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            disabled={joining}
            placeholder="Enter meeting code or link"
            aria-label="Meeting code or link"
            aria-invalid={Boolean(error)}
            aria-describedby={hintId}
            data-testid="join-meeting-input"
            className="h-9 w-full min-w-0 bg-transparent text-sm text-white placeholder:text-white/40 outline-none disabled:opacity-60"
          />
        </div>

        <button
          onClick={handleJoinMeeting}
          disabled={!canJoin}
          aria-busy={joining}
          aria-label={joining ? "Joining meeting" : "Join meeting"}
          data-testid="join-meeting-button"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-blue-500 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-500/90 focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {joining ? (
            <>
              <Loader2
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
              Joining
            </>
          ) : (
            <>
              Join
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {/* Helper / error text */}
      <div className="mt-2 flex items-center justify-between px-1">
        <p
          id={hintId}
          role={error ? "alert" : undefined}
          aria-live="polite"
          className="text-[11px] uppercase tracking-wider text-white/40"
          data-testid="join-meeting-hint"
        >
          {error ? (
            <span className="text-red-400 normal-case tracking-normal">
              {error}
            </span>
          ) : isUrl ? (
            "Link detected · we'll extract the code"
          ) : (
            "Paste a link or type the code"
          )}
        </p>
      </div>
    </div>
  );
}
