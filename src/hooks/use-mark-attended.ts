"use client";

import { useState } from "react";
import { markMeetingAttended } from "@/api/meetings";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { markMockMeetingAttended } from "@/data/mock-meeting-attendance";
import { showRequestErrorToast } from "@/lib/toast";
import type { AttendanceActions } from "@/types/meeting";

/**
 * Marks that the current person attended a meeting, which can't be undone, then calls `onSaved`. In
 * live mode the database enforces both that and when they can. Mock mode keeps it in this browser tab.
 */
export function useMarkAttended(onSaved: () => void): AttendanceActions {
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [isSavingAttendance, setIsSavingAttendance] = useState(false);

  async function handleMarkAttended(meetingId: string, date: string) {
    setIsSavingAttendance(true);
    try {
      if (dataMode === "mock") {
        markMockMeetingAttended(meetingId, currentUser.id, date);
      } else {
        await markMeetingAttended(meetingId, date);
      }
      onSaved();
    } catch (saveError) {
      showRequestErrorToast(saveError, "mark this meeting as attended");
    } finally {
      setIsSavingAttendance(false);
    }
  }

  return {
    isSavingAttendance,
    onMarkAttended: (meetingId, date) => void handleMarkAttended(meetingId, date),
  };
}
