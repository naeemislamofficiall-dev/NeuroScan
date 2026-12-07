import { messages } from "@/constants/messages";
import { cn } from "@/lib/utils";

export function DisclaimerNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)} data-testid="disclaimer">
      {messages.app.disclaimer}
    </p>
  );
}
