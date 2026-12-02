import { Suspense } from "react";
import AccessLogView from "@/components/access-log/access-log-view";

/** Access log (US-9.3). Only people on the viewer list get data; the database enforces that. */
export default function AccessLogPage() {
  // The view starts from today's date, so it can't be prerendered.
  return (
    <Suspense fallback={null}>
      <AccessLogView />
    </Suspense>
  );
}
