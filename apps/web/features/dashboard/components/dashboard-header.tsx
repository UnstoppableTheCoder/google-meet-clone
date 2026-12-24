import { motion } from "framer-motion";
import { Hand, Video, Clock } from "lucide-react";
import StatCard from "./stat-card";

const springIn = {
  initial: { x: 40, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { type: "spring", stiffness: 300, damping: 32 },
} as const;

export default function DashboardHeader() {
  return (
    <motion.section
      {...springIn}
      className="mb-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end"
    >
      <div className="space-y-3">
        <span
          className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-white/60"
          data-testid="welcome-pill"
        >
          <Hand className="h-3.5 w-3.5 text-blue-300" aria-hidden />
          Welcome back
        </span>

        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Dashboard
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-white/60">
          Start a new meeting, join with a meeting code, or quickly continue
          from your recent conversations.
        </p>
      </div>

      <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto">
        <StatCard
          testId="stat-meetings"
          label="Meetings"
          value="24"
          Icon={Video}
        />

        <StatCard
          testId="stat-hours"
          label="Hours"
          value="18h"
          Icon={Clock}
        />
      </div>
    </motion.section>
  );
}