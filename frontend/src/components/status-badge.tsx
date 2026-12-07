import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { messages } from "@/constants/messages";
import { cn } from "@/lib/utils";

export type BadgeKind =
  | "pending_review"
  | "reviewed"
  | "failed"
  | "processing"
  | "tumor_suspected"
  | "no_tumor_suspected"
  | "low_confidence";

const STYLES: Record<BadgeKind, { icon: LucideIcon; className: string }> = {
  pending_review: { icon: Clock, className: "bg-warning/25 text-warning-foreground" },
  reviewed: { icon: CheckCircle2, className: "bg-success/15 text-success" },
  failed: { icon: XCircle, className: "bg-danger/15 text-danger" },
  processing: { icon: Loader2, className: "bg-muted text-muted-foreground" },
  tumor_suspected: { icon: AlertTriangle, className: "bg-warning/25 text-warning-foreground" },
  no_tumor_suspected: { icon: Info, className: "bg-info/15 text-info" },
  low_confidence: { icon: AlertTriangle, className: "bg-warning/25 text-warning-foreground" },
};

/** Always shows an icon and a text label, never colour alone. */
export function StatusBadge({ kind, className }: { kind: BadgeKind; className?: string }) {
  const { icon: Icon, className: tone } = STYLES[kind];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium",
        tone,
        className,
      )}
    >
      <Icon className={cn("h-4 w-4", kind === "processing" && "animate-spin")} aria-hidden />
      {messages.status[kind]}
    </span>
  );
}
