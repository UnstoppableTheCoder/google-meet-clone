"use client";

import { motion } from "framer-motion";
import { Hand, Video, Clock } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import RecentMeetings from "./components/recent-meetings";
import { useState } from "react";
import MeetingActions from "./components/meeting-actions";
import DashboardHeader from "./components/dashboard-header";

const springIn = {
  initial: { x: 40, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { type: "spring", stiffness: 300, damping: 32 },
} as const;

export default function DashboardPage() {

  return (
    <div
      className="min-h-screen bg-[#0b0c0f] text-white"
      style={{ colorScheme: "dark" }}
      data-testid="dashboard-page"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 pt-24">
        {/* Hero */}
        <DashboardHeader />

        {/* Quick Actions */}
        <motion.section
          {...springIn}
          transition={{ ...springIn.transition, delay: 0.05 }}
          className="rounded-2xl border border-white/5 bg-[#111317]/95 shadow-2xl shadow-black/40 backdrop-blur-xl"
          data-testid="quick-actions-panel"
        >
          <div className="border-b border-white/5 px-4 py-3 sm:px-6">
            <h2 className="text-base font-semibold leading-tight">
              Quick Actions
            </h2>
            <p className="mt-1 text-xs text-white/50">
              Create a meeting or join one using a meeting code.
            </p>
          </div>
          <MeetingActions />
        </motion.section>
        {/* Recent Meetings */}


        <RecentMeetings />

      </div>
    </div>
  );
}

