"use client";

import { ErrorPageView } from "@/components/error-page-view";
import { messages } from "@/constants/messages";

/** The error object is not rendered, so no internal detail reaches the user. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorPageView
      code="500"
      title={messages.errorPages.serverTitle}
      text={messages.errorPages.server}
      reference={error.digest}
      onRetry={reset}
    />
  );
}
