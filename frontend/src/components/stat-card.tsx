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
    <div className="flex h-full items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
      {Icon && (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10">
          <Icon
            className={cn("icon-float h-7 w-7", highlight ? "text-danger" : "text-primary", iconClassName)}
            aria-hidden
          />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-muted-foreground">{label}</p>
        <p className={cn("font-mono text-3xl font-bold tabular-nums", highlight && "text-danger")}>
          {value === null ? "-" : <CountUp value={value} />}
        </p>
        {trend !== null && trend !== undefined ? (
          <p className={cn("flex items-center gap-1 text-xs font-semibold", up ? "text-success" : "text-danger")}>
            <TrendIcon className="h-3.5 w-3.5" aria-hidden />
            {Math.abs(trend)}%{" "}
            <span className="font-normal text-muted-foreground">{messages.dashboard.vsLastWeek}</span>
          </p>
        ) : (
          hint && <p className="text-xs text-muted-foreground">{hint}</p>
        )}
      </div>
    </div>
  );
}