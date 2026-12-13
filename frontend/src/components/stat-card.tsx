import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "./card";

interface StatCardProps {
  label: string;
  value: number | null;
  icon?: LucideIcon;
  hint?: string;
  /** Colours the number red when it is above zero. The label still says what it is. */
  alert?: boolean;
}

export function StatCard({ label, value, icon: Icon, hint, alert }: StatCardProps) {
  const highlight = alert && (value ?? 0) > 0;
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground">{label}</p>
        {Icon && (
          <Icon className={cn("h-5 w-5", highlight ? "text-danger" : "text-primary")} aria-hidden />
        )}
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className={cn("font-mono text-3xl font-bold tabular-nums", highlight && "text-danger")}>
          {value === null ? "-" : value.toLocaleString()}
        </p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );
}
