import { ErrorPageView } from "@/components/error-page-view";
import { messages } from "@/constants/messages";

export default function NotFoundRoute() {
  return (
    <ErrorPageView
      code="404"
      title={messages.errorPages.notFoundTitle}
      text={messages.errorPages.notFound}
    />
  );
}
