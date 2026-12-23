import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { messages } from "@/constants/messages";
import { cn } from "@/lib/utils";
import { CountUp } from "./motion";

interface StatCardProps {
  label: string;
  value: number | null;
  icon?: LucideIcon;
  hint?: string;
  alert?: boolean;
  iconClassName?: string;
  /** Percent change vs the previous period. */
  trend?: number | null;
}

export function StatCard({ label, value, icon: Icon, hint, alert, iconClassName, trend }: StatCardProps) {
  const highlight = alert && (value ?? 0) > 0;
  const up = (trend ?? 0) >= 0;
  const TrendIcon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="h-full rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <Icon
              className={cn("h-8 w-8 shrink-0", highlight ? "text-danger" : "text-primary", iconClassName)}
            aria-hidden
          />
        )}
      </div>
      <p className={cn("mt-2 text-4xl font-semibold tabular-nums", highlight && "text-danger")}>
        {value === null ? "-" : <CountUp value={value} />}
      </p>
      {trend !== null && trend !== undefined ? (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <TrendIcon className="h-3.5 w-3.5" aria-hidden />
          <span className="font-semibold">{Math.abs(trend)}%</span>
          {messages.dashboard.vsLastWeek}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}