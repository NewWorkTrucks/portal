"use client";

import { useState } from "react";
import { setMeetingAttended } from "@/api/meetings";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { setMockMeetingAttended } from "@/data/mock-meeting-attendance";
import { showRequestErrorToast } from "@/lib/toast";
import type { AttendanceActions } from "@/types/meeting";

/**
 * Marks or unmarks that the current person attended a meeting, then calls `onSaved`. In live mode the
 * database enforces when they can. Mock mode keeps it in this browser tab.
 */
export function useSetAttended(onSaved: () => void): AttendanceActions {
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [isSavingAttendance, setIsSavingAttendance] = useState(false);

  async function handleSetAttended(meetingId: string, date: string, isAttended: boolean) {
    setIsSavingAttendance(true);
    try {
      if (dataMode === "mock") {
        setMockMeetingAttended(meetingId, currentUser.id, date, isAttended);
      } else {
        await setMeetingAttended(meetingId, date, isAttended);
      }
      onSaved();
    } catch (saveError) {
      showRequestErrorToast(saveError, isAttended ? "mark this meeting as attended" : "undo this");
    } finally {
      setIsSavingAttendance(false);
    }
  }

  return {
    isSavingAttendance,
    onSetAttended: (meetingId, date, isAttended) => void handleSetAttended(meetingId, date, isAttended),
  };
}
