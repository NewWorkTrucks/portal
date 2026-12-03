import type { Metadata } from "next";
import { Suspense } from "react";
import PastMeetingsView from "@/components/meetings/past-meetings-view";
import PortalFeatureGate from "@/components/portal-feature-gate";

export const metadata: Metadata = {
  title: "Meetings",
};

/** Past meetings and attendance. The database decides which records each person can see. */
export default function MeetingsPage() {
  // The view starts from today's date, so it can't be prerendered.
  return (
    <PortalFeatureGate feature="meetings" isPage>
      <Suspense fallback={null}>
        <PastMeetingsView />
      </Suspense>
    </PortalFeatureGate>
  );
}
