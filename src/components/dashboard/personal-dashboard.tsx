"use client";

import { useState } from "react";
import DailyTasksPanel from "@/components/daily-tasks/daily-tasks-panel";
import TodaysMeetingsPanel from "@/components/meetings/todays-meetings-panel";
import PortalFeatureGate from "@/components/portal-feature-gate";

/** The person's own meetings and Daily Tasks. Meetings are to-dos too, so changing one reloads Daily Tasks. */
export default function PersonalDashboard() {
  const [meetingChangeCount, setMeetingChangeCount] = useState(0);

  function handleChangeMeetings() {
    setMeetingChangeCount((currentCount) => currentCount + 1);
  }

  return (
    <>
      <PortalFeatureGate feature="meetings">
        <TodaysMeetingsPanel onChangeMeetings={handleChangeMeetings} />
      </PortalFeatureGate>
      <DailyTasksPanel meetingChangeCount={meetingChangeCount} />
    </>
  );
}
