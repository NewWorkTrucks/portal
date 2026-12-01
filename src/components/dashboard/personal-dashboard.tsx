"use client";

import { useState } from "react";
import DailyTasksPanel from "@/components/daily-tasks/daily-tasks-panel";
import TodaysMeetingsPanel from "@/components/meetings/todays-meetings-panel";
import PortalFeatureGate from "@/components/portal-feature-gate";
import { useMarkAttended } from "@/hooks/use-mark-attended";

/**
 * The person's own meetings and Daily Tasks. Meetings are to-dos too, so a change or attendance saved
 * in one reloads both.
 */
export default function PersonalDashboard() {
  const attendanceActions = useMarkAttended(handleChangeMeetings);

  const [meetingChangeCount, setMeetingChangeCount] = useState(0);

  function handleChangeMeetings() {
    setMeetingChangeCount((currentCount) => currentCount + 1);
  }

  return (
    <>
      <PortalFeatureGate feature="meetings">
        <TodaysMeetingsPanel
          meetingChangeCount={meetingChangeCount}
          onChangeMeetings={handleChangeMeetings}
          {...attendanceActions}
        />
      </PortalFeatureGate>
      <DailyTasksPanel meetingChangeCount={meetingChangeCount} {...attendanceActions} />
    </>
  );
}
