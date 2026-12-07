import { ErrorPageView } from "@/components/error-page-view";
import { messages } from "@/constants/messages";

export default function ForbiddenPage() {
  return (
    <ErrorPageView
      code="403"
      title={messages.errorPages.forbiddenTitle}
      text={messages.errorPages.forbidden}
    />
  );
}
