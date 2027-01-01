"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Video,
  VideoOff,
  ArrowRight,
  Plus,
  Link2,
  Users,
  ShieldCheck,
} from "lucide-react";

import { Card, CardContent } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";

export default function Meeting() {
  const [joinMeetingId, setJoinMeetingId] = useState("");
  const router = useRouter();

  const handleCreateMeeting = () => {
    const bytes = new Uint8Array(5);
    window.crypto.getRandomValues(bytes);

    const meetingId = Array.from(bytes)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    router.push(`/meeting/${meetingId}`);
  };

  const handleJoinMeeting = () => {
    const meetingId = joinMeetingId.trim();

    if (!meetingId) return;

    router.push(`/meeting/${meetingId}`);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0b0d10] text-white">
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-blue-500/5 blur-3xl" />
      </div>

      {/* Main content */}
      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-16">
        <div className="w-full max-w-3xl space-y-10">
          {/* Header */}
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-xl">
                <Video className="h-4 w-4 text-blue-300" />
                MeetFlow
                <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
                Video meetings
                <br />
                <span className="text-blue-400">made simple.</span>
              </h1>

              <p className="mx-auto max-w-xl text-base leading-7 text-white/60 sm:text-lg">
                Connect with your team, share ideas, and collaborate in real
                time. Start a meeting or join one with a code.
              </p>
            </div>
          </div>

          {/* Meeting card */}
          <Card className="overflow-hidden rounded-3xl border border-white/10 bg-[#111317]/90 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <CardContent className="space-y-8 p-6 sm:p-10">
              {/* Create meeting */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/15">
                    <Plus className="h-5 w-5 text-blue-300" />
                  </div>

                  <div className="text-left">
                    <h2 className="font-semibold text-white">
                      Start a new meeting
                    </h2>
                    <p className="text-sm text-white/50">
                      Create a room and invite others.
                    </p>
                  </div>
                </div>

                <Button
                  onClick={handleCreateMeeting}
                  className="h-12 w-full rounded-xl border border-blue-400/20 bg-blue-600 font-semibold text-white shadow-lg shadow-blue-500/10 transition-all duration-200 hover:bg-blue-500"
                >
                  <Video className="mr-2 h-5 w-5" />
                  Create New Meeting
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10" />
                </div>

                <div className="relative flex justify-center">
                  <span className="bg-[#111317] px-4 text-xs font-medium uppercase tracking-[0.2em] text-white/40">
                    Or join an existing meeting
                  </span>
                </div>
              </div>

              {/* Join meeting */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                    <Link2 className="h-5 w-5 text-white/70" />
                  </div>

                  <div className="text-left">
                    <h2 className="font-semibold text-white">Join a meeting</h2>
                    <p className="text-sm text-white/50">
                      Enter the meeting code shared with you.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Input
                    placeholder="Enter meeting code"
                    value={joinMeetingId}
                    onChange={(e) => setJoinMeetingId(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleJoinMeeting();
                      }
                    }}
                    className="h-12 flex-1 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-blue-400"
                  />

                  <Button
                    onClick={handleJoinMeeting}
                    disabled={!joinMeetingId.trim()}
                    className="h-12 rounded-xl bg-white/10 px-8 font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-40"
                  >
                    Join Meeting
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bottom features */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-sm text-white/40">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Real-time collaboration
            </div>

            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Secure meetings
            </div>

            <div className="flex items-center gap-2">
              <VideoOff className="h-4 w-4" />
              Easy controls
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
