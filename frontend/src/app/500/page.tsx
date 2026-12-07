export const dynamic = "force-dynamic";

import { ErrorPageView } from "@/components/error-page-view";
import { messages } from "@/constants/messages";

export default function ServerErrorPage() {
  return (
    <ErrorPageView
      code="500"
      title={messages.errorPages.serverTitle}
      text={messages.errorPages.server}
    />
  );
}
