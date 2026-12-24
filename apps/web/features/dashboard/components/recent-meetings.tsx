
"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Video, Inbox, Clock3, AlertCircle, RefreshCw } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { getRecentMeetings } from "@/features/meeting/actions/meeting";
import { Button } from "@repo/ui/components/button";

// Types
type MeetingHistory = {
    id: string;
    meetingId: string;
    meetingTitle: string;
    joinedAt: Date | null;
    leftAt: Date | null;
};

const INITIAL_COUNT = 8;
const springIn = {
    initial: { x: 20, opacity: 0 },
    animate: { x: 0, opacity: 1 },
    transition: {
        type: "spring",
        stiffness: 300,
        damping: 32,
    },
} as const;


// Main Component
export default function RecentMeetings() {
    const { data: session, isPending } = authClient.useSession();
    const userId = session?.user?.id;

    const [recentMeetings, setRecentMeetings] = useState<MeetingHistory[]>([]);
    const [showAllMeetings, setShowAllMeetings] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [retryCount, setRetryCount] = useState(0);

    // Fetch meetings
    useEffect(() => {
        let cancelled = false;
        if (isPending) return;

        if (!userId) {
            setRecentMeetings([]);
            setLoading(false);
            return;
        }

        async function loadMeetings() {
            if (!userId) return;

            setLoading(true);
            setError(false);

            try {
                const result = await getRecentMeetings(userId);

                if (!cancelled) {
                    setRecentMeetings(result.meetingsHistory ?? []);
                }
            } catch (err) {
                console.error("Failed to fetch recent meetings:", err);

                if (!cancelled) {
                    setError(true);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadMeetings();

        return () => {
            cancelled = true;
        };
    }, [userId, isPending, retryCount]);

    const handleRetry = useCallback(() => {
        setRetryCount((count) => count + 1);
    }, []);

    // Derived state
    const hasMeetings = recentMeetings.length > 0;
    const hasMoreMeetings = recentMeetings.length > INITIAL_COUNT;
    const visibleMeetings = showAllMeetings
        ? recentMeetings
        : recentMeetings.slice(0, INITIAL_COUNT);

    return (
        <motion.section
            {...springIn}
            transition={{
                ...springIn.transition,
                delay: 0.1,
            }}
            className="mt-6 overflow-hidden rounded-2xl border border-white/5 bg-[#111317]/95 shadow-2xl shadow-black/40 backdrop-blur-xl"
            data-testid="recent-meetings-panel"
        >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-4 sm:px-6">
                <div>
                    <h2 className="text-base font-semibold leading-tight">
                        Recent Meetings
                    </h2>

                    <p className="mt-1 text-xs text-white/50">
                        Access your latest meetings in one click.
                    </p>
                </div>

                {hasMoreMeetings && !loading && !error && (
                    <Button
                        variant="ghost"
                        aria-label={
                            showAllMeetings
                                ? "Show fewer meetings"
                                : "View all recent meetings"
                        }
                        aria-expanded={showAllMeetings}
                        aria-controls="recent-meetings-list"
                        data-testid="view-all-recent-btn"
                        onClick={() => setShowAllMeetings((value) => !value)}
                        className="rounded-full bg-white/5 px-4 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        {showAllMeetings ? "Show less" : "View All"}
                    </Button>
                )}
            </div>

            {/* Content */}
            <div className="p-4 sm:p-6">
                {loading ? (
                    <MeetingSkeleton />
                ) : error ? (
                    <MeetingError onRetry={handleRetry} />
                ) : !hasMeetings ? (
                    <EmptyMeetings />
                ) : (
                    <div
                        id="recent-meetings-list"
                        data-testid="recent-meetings-scroll"
                        className={
                            showAllMeetings
                                ? "max-h-[340px] overflow-y-auto overscroll-contain pr-1"
                                : ""
                        }
                    >
                        <div
                            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                            data-testid="recent-meetings-list"
                        >
                            {visibleMeetings.map((meeting, index) => (
                                <MeetingCard
                                    key={meeting.id}
                                    meeting={meeting}
                                    index={index}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </motion.section>
    );
}

// Loading Skeleton
function MeetingSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
                <div
                    key={index}
                    className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-4"
                >
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-white/10" />

                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
                        <div className="h-2.5 w-1/3 animate-pulse rounded bg-white/5" />
                    </div>
                </div>
            ))}
        </div>
    );
}

// Empty State
function EmptyMeetings() {
    return (
        <div
            className="flex flex-col items-center justify-center gap-3 py-16 text-center"
            data-testid="recent-meetings-empty"
        >
            <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/5 bg-white/5"
                aria-hidden
            >
                <Inbox className="h-5 w-5 text-white/50" />
            </div>

            <div className="space-y-1">
                <p className="text-sm font-medium text-white/90">
                    No meetings yet
                </p>

                <p className="text-xs text-white/50">
                    Your recent meetings will show up here.
                </p>
            </div>
        </div>
    );
}

// Error State
function MeetingError({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-red-400" />

            <div className="space-y-1">
                <p className="text-sm font-medium text-white/90">
                    Couldn't load meetings
                </p>
                <p className="text-xs text-white/50">
                    Something went wrong. Please try again.
                </p>
            </div>

            <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="gap-2"
            >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
            </Button>
        </div>
    );
}

// Meeting Card
function MeetingCard({
    meeting,
    index,
}: {
    meeting: MeetingHistory;
    index: number;
}) {
    const duration = getDuration(meeting.joinedAt, meeting.leftAt);

    return (
        <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{
                type: "spring",
                stiffness: 300,
                damping: 32,
                delay: Math.min(index * 0.03, 0.18),
            }}
            className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.04] p-4 transition-colors duration-200 hover:border-white/10 hover:bg-white/[0.08]"
            data-testid={`recent-meeting-${meeting.id}`}
        >
            <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 ring-1 ring-white/10 transition-colors group-hover:bg-blue-500/20"
                aria-hidden
            >
                <Video className="h-5 w-5 text-blue-200" />
            </div>

            <div className="min-w-0 flex-1">
                <h3
                    className="truncate text-sm font-medium text-white/90"
                    title={meeting.meetingTitle}
                >
                    {meeting.meetingTitle}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/45">
                    <span className="flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {duration}
                    </span>

                    <span aria-hidden>·</span>

                    <span>{formatMeetingDate(meeting.joinedAt)}</span>
                </div>
            </div>
        </motion.div>
    );
}

// Helpers
function getDuration(
    joinedAt: MeetingHistory["joinedAt"],
    leftAt: MeetingHistory["leftAt"],
) {
    if (!joinedAt) return "Duration unavailable";
    if (!leftAt) return "In progress";

    const start = new Date(joinedAt).getTime();
    const end = new Date(leftAt).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
        return "—";
    }

    const totalSeconds = Math.floor((end - start) / 1000);

    if (totalSeconds < 60) return "Less than a minute";

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

function formatMeetingDate(date: MeetingHistory["joinedAt"]) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (!Number.isFinite(parsedDate.getTime())) {
        return "Date unavailable";
    }

    return new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(parsedDate);
}