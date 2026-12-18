import { CalendarDays, ChevronDown } from "lucide-react";

interface DashboardHeaderProps {
  title: string;
  subtitle: string;
  dateLabel: string;
  actions?: React.ReactNode;
}

function Lifeline() {
  const beat =
    "M0 20 H50 L58 20 L66 6 L76 34 L84 12 L90 20 H140";
  return (
    <div
      className="relative hidden h-10 w-56 overflow-hidden sm:block"
      style={{
        color: "hsl(var(--danger))",
        maskImage: "linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent)",
      }}
      aria-hidden
    >
      <svg
        viewBox="0 0 560 40"
        className="ecg-track h-10 w-[200%]"
        preserveAspectRatio="none"
        fill="none"
      >
        {[0, 140, 280, 420].map((x) => (
          <path
            key={x}
            d={beat}
            transform={`translate(${x} 0)`}
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
}

export function DashboardHeader({ title, subtitle, dateLabel, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>
        <Lifeline />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {actions}
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold shadow-sm">
          <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
          {dateLabel}
          <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
        </div>
      </div>
    </div>
  );
}