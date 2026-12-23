import { CalendarDays } from "lucide-react";

interface DashboardHeaderProps {
  title: string;
  subtitle: string;
  dateLabel: string;
  actions?: React.ReactNode;
}

export function DashboardHeader({ title, subtitle, dateLabel, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <p className="flex items-center gap-2 text-muted-foreground">
          <CalendarDays className="h-4 w-4" aria-hidden />
          {dateLabel}
        </p>
        {actions}
      </div>
    </div>
  );
}