import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { messages } from "@/constants/messages";
import { Button } from "./button";
import { DisclaimerNote } from "./disclaimer-note";

interface ErrorPageViewProps {
  code: string;
  title: string;
  text: string;
  reference?: string;
  onRetry?: () => void;
}

/** Plain, user-safe error screen. Never shows stack traces or raw messages. */
export function ErrorPageView({ code, title, text, reference, onRetry }: ErrorPageViewProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <ShieldAlert className="h-12 w-12 text-primary" aria-hidden />
      <p className="text-sm font-semibold text-muted-foreground">{code}</p>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>{text}</p>
      {reference && (
        <p className="text-muted-foreground">{messages.errorPages.reference(reference)}</p>
      )}
      <div className="flex gap-2">
        {onRetry && <Button onClick={onRetry}>{messages.errorPages.tryAgain}</Button>}
        <Button asChild variant="outline">
          <Link href="/dashboard">{messages.errorPages.goHome}</Link>
        </Button>
      </div>
      <DisclaimerNote className="mt-6" />
    </main>
  );
}
