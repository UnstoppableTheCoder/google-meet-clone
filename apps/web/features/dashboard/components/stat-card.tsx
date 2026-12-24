import { LucideIcon } from "lucide-react";

export default function StatCard({
  label,
  value,
  Icon,
  testId,
}: {
  label: string;
  value: string;
  Icon: LucideIcon;
  testId: string;
}) {
  return (
    <div
      className="flex items-center justify-between gap-x-3 rounded-2xl border border-white/5 bg-white/[0.04] px-5 py-4 transition-colors hover:bg-white/10"
      data-testid={testId}
    >
      <div className="flex flex-col gap-y-1">
        <p className="text-[11px] uppercase tracking-wider text-white/50">
          {label}
        </p>
        <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white">
          {value}
        </p>
      </div>
      <div
        className="flex size-12 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10"
        aria-hidden
      >
        <Icon className="size-7 text-blue-300" />
      </div>
    </div>
  );
}
