import { AlertCircle, Inbox } from "lucide-react";
import { messages } from "@/constants/messages";
import { Button } from "./button";

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
      <Inbox className="h-8 w-8" aria-hidden />
      <p>{text}</p>
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
      <AlertCircle className="h-8 w-8 text-danger" aria-hidden />
      <p>{text}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          {messages.common.retry}
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className = "h-6 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-muted ${className}`} aria-hidden />;
}

export function PageLoading() {
  return (
    <div className="space-y-3" role="status" aria-label={messages.common.loading}>
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export function Notice({
  tone,
  title,
  children,
}: {
  tone: "warning" | "info" | "danger";
  title?: string;
  children: React.ReactNode;
}) {
  const classes = {
    warning: "border-warning bg-warning/20",
    info: "border-info bg-info/10",
    danger: "border-danger bg-danger/10",
  }[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`rounded-md border-l-4 p-3 ${classes}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
