"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ArrowRight, Link2, Keyboard, Loader2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { authClient } from "@/lib/auth-client";
import { createMeeting, getMeeting } from "../actions/meeting";

const MEETING_ID_RE = /^[A-Za-z0-9_-]{4,}$/;

/**
 * Extracts a meeting ID from a raw ID, a full URL, or a /meeting/:id path.
 * Returns null if nothing looks like a valid ID.
 */
function extractMeetingId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  let candidate: string | null = null;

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
    const pathMatch = value.match(/\/meeting\/([^/?#]+)/i);
    if (pathMatch?.[1]) candidate = pathMatch[1];
  }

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
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const trimmed = joinInput.trim();
  const isUrl = /^https?:\/\//i.test(trimmed);
  const isBusy = creating || joining;
  const canJoin = trimmed.length > 0 && !isBusy;

  const ensureAuthed = (): string | null => {
    if (!user?.id) {
      toast.error("Please sign in to continue");
      router.push("/sign-in");
      return null;
    }
    return user.id;
  };

  const handleCreateMeeting = async () => {
    if (isBusy) return;
    const userId = ensureAuthed();
    if (!userId) return;

    setCreating(true);
    try {
      const meeting = await createMeeting({
        userId,
        meetingTitle: "Meet",
        isHost: true,
        startTime: new Date(),
        endTime: null,
      });

      if (!meeting) {
        toast.error("Could not create meeting, please try again");
        return;
      }

      router.push(`/meeting/${meeting.meetingId}`);
    } catch (err) {
      console.error("Error creating the meeting:", err);
      toast.error("Error creating the meeting");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinMeeting = async () => {
    if (isBusy) return;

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
    if (e.key !== "Enter" || isBusy) return;
    e.preventDefault();
    handleJoinMeeting();
  };

  const hintId = "join-meeting-hint";

  return (
    <div className="w-full" data-testid="join-meeting-row">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        {/* Primary CTA */}
        <Button
          onClick={handleCreateMeeting}
          disabled={isBusy}
          aria-busy={creating}
          aria-label={creating ? "Creating meeting" : "Start a new meeting"}
          data-testid="new-meeting-btn"
          className="group inline-flex h-10 items-center justify-center gap-2 rounded-full bg-blue-500 px-5 text-sm font-medium text-white shadow-none transition-colors hover:bg-blue-500/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-70"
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

        {/* Join row (sunken tray) */}
        <div
          className={`flex flex-1 items-center gap-2 rounded-full border bg-black/20 p-1 pl-4 transition-colors ${
            error
              ? "border-red-500/40"
              : "border-white/10 focus-within:border-white/20"
          }`}
        >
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

          <Input
            placeholder="Enter meeting code or link"
            value={joinInput}
            onChange={(e) => {
              setJoinInput(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            disabled={isBusy}
            aria-label="Meeting code or link"
            aria-invalid={Boolean(error)}
            aria-describedby={hintId}
            data-testid="meeting-code-input"
            className="h-9 flex-1 border-0 bg-transparent px-0 font-mono text-sm tracking-wide text-white placeholder:font-sans placeholder:text-white/40 focus-visible:ring-0 disabled:opacity-60"
          />

          <Button
            onClick={handleJoinMeeting}
            disabled={!canJoin}
            aria-busy={joining}
            aria-label={joining ? "Joining meeting" : "Join meeting"}
            data-testid="join-meeting-btn"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-blue-500/15 px-4 text-xs font-medium uppercase tracking-wider text-blue-200 transition-colors hover:bg-blue-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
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
          </Button>
        </div>
      </div>

      {/* Helper / error text */}
      <p
        id={hintId}
        role={error ? "alert" : undefined}
        aria-live="polite"
        className="mt-2 px-1 text-[11px] uppercase tracking-wider text-white/40"
        data-testid="join-meeting-hint"
      >
        {error ? (
          <span className="normal-case tracking-normal text-red-400">
            {error}
          </span>
        ) : isUrl ? (
          "Link detected · we'll extract the code"
        ) : (
          "Paste a link or type the code"
        )}
      </p>
    </div>
  );
}
