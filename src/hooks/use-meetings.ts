"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMeeting as addMeetingRequest,
  cancelMeeting as cancelMeetingRequest,
  changeMeeting as changeMeetingRequest,
  getMeetingAttendance,
  getMyMeetings,
  skipMeetingDate as skipMeetingDateRequest,
} from "@/api/meetings";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { getMeetingIdsWithReadAiContent } from "@/api/meeting-artifacts";
import { linkMeetingCalendarEvent } from "@/api/meetings";
import { getMockMeetingAttendance } from "@/data/mock-meeting-attendance";
import {
  getMockCalendarEventFields,
  getMockIntegrationStatuses,
  getMockMeetingIdsWithReadAiContent,
} from "@/data/mock-calendar-events";
import { buildMockMeetings } from "@/data/mock-meetings";
import { getCentralToday } from "@/lib/daily-tasks";
import { getStartOfCentralToday, isGoogleCalendarEventLink, isInMeeting } from "@/lib/meetings";
import { describeRequestError } from "@/lib/request-error";
import { showRequestErrorToast } from "@/lib/toast";
import type { Meeting, MeetingFields, MeetingsLoadState, MeetingsState } from "@/types/meeting";

/**
 * The current person's meetings from today on (US-2.1). In live mode the database enforces who sees
 * and changes each one. Mock mode applies the same rule in this browser tab only. Loads again when
 * `meetingChangeCount` goes up.
 */
export function useMeetings(meetingChangeCount: number): MeetingsState {
  const { currentUser, teamMembers } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [storedLoadState, setStoredLoadState] = useState<MeetingsLoadState>({ status: "loading" });
  // Bumped to load again.
  const [reloadCount, setReloadCount] = useState(0);

  const isLiveMode = dataMode === "live";

  const loadState = useMemo((): MeetingsLoadState => {
    // Live mode already has only the person's own meetings. Mock mode holds everyone's.
    if (isLiveMode || storedLoadState.status !== "ready") {
      return storedLoadState;
    }
    return {
      ...storedLoadState,
      meetings: storedLoadState.meetings.filter((meeting) => isInMeeting(meeting, currentUser, teamMembers)),
    };
  }, [storedLoadState, isLiveMode, currentUser, teamMembers]);

  function reloadMeetings() {
    setReloadCount((currentCount) => currentCount + 1);
  }

  function updateStoredMeetings(getNextMeetings: (meetings: Meeting[]) => Meeting[]) {
    setStoredLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { ...previousLoadState, meetings: getNextMeetings(previousLoadState.meetings) }
        : previousLoadState,
    );
  }

  /**
   * Fills a meeting from its Google Calendar event link. In live mode the server does it, and the list
   * reloads. In mock mode the sample event fills in, if Google is "connected" in mock mode.
   */
  async function applyCalendarEventLink(meeting: Meeting, eventUrl: string): Promise<Meeting> {
    if (!isLiveMode) {
      if (getMockIntegrationStatuses().google.status !== "connected") {
        throw new Error("Connect Google Calendar in Settings, Connections first.");
      }
      return { ...meeting, ...getMockCalendarEventFields() };
    }
    await linkMeetingCalendarEvent(meeting.id, eventUrl);
    return meeting;
  }

  async function addMeeting(fields: MeetingFields) {
    const savedMeeting: Meeting = isLiveMode
      ? await addMeetingRequest(fields)
      : { ...fields, id: crypto.randomUUID(), organizerId: currentUser.id, skippedDates: [] };
    let addedMeeting = savedMeeting;
    if (fields.eventUrl && isGoogleCalendarEventLink(fields.eventUrl)) {
      try {
        addedMeeting = await applyCalendarEventLink(savedMeeting, fields.eventUrl);
      } catch (linkError) {
        // The meeting is saved; only the calendar details didn't fill in.
        showRequestErrorToast(linkError, "fill in this meeting from Google Calendar", "The meeting was saved without the calendar details.");
      }
    }
    updateStoredMeetings((meetings) => [...meetings, addedMeeting]);
    if (isLiveMode) {
      // A load that started before the save could finish after it and hide the new meeting.
      reloadMeetings();
    }
  }

  async function changeMeeting(meetingId: string, fields: MeetingFields) {
    const savedMeeting = isLiveMode ? await changeMeetingRequest(meetingId, fields) : null;
    let changedMeeting = savedMeeting ?? null;
    if (fields.eventUrl && isGoogleCalendarEventLink(fields.eventUrl)) {
      try {
        const meetingToLink = savedMeeting ?? { ...fields, id: meetingId, organizerId: currentUser.id, skippedDates: [] };
        changedMeeting = await applyCalendarEventLink(meetingToLink, fields.eventUrl);
      } catch (linkError) {
        showRequestErrorToast(linkError, "fill in this meeting from Google Calendar", "The meeting was saved without the calendar details.");
      }
    }
    updateStoredMeetings((meetings) =>
      meetings.map((meeting) => (meeting.id === meetingId ? (changedMeeting ?? { ...meeting, ...fields }) : meeting)),
    );
    if (isLiveMode) {
      reloadMeetings();
    }
  }

  async function cancelMeeting(meetingId: string) {
    if (isLiveMode) {
      await cancelMeetingRequest(meetingId);
    }
    updateStoredMeetings((meetings) => meetings.filter((meeting) => meeting.id !== meetingId));
    if (isLiveMode) {
      reloadMeetings();
    }
  }

  async function skipMeetingDate(meetingId: string, date: string) {
    if (isLiveMode) {
      await skipMeetingDateRequest(meetingId, date);
    }
    updateStoredMeetings((meetings) =>
      meetings.map((meeting) =>
        meeting.id === meetingId ? { ...meeting, skippedDates: [...meeting.skippedDates, date] } : meeting,
      ),
    );
    if (isLiveMode) {
      reloadMeetings();
    }
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadMeetings() {
      try {
        if (!isLiveMode) {
          // Keep changes made in this tab when the list reloads.
          const mockIdsWithReadAi = new Set(getMockMeetingIdsWithReadAiContent());
          setStoredLoadState((previousLoadState) => ({
            status: "ready",
            meetings:
              previousLoadState.status === "ready"
                ? previousLoadState.meetings
                : buildMockMeetings().map((meeting) => ({ ...meeting, hasReadAiContent: mockIdsWithReadAi.has(meeting.id) })),
            attendance: getMockMeetingAttendance(),
          }));
          return;
        }
        const [loadedMeetings, attendance] = await Promise.all([
          getMyMeetings(getStartOfCentralToday()),
          getMeetingAttendance(getCentralToday()),
        ]);
        const meetingIdsWithReadAi = new Set(await getMeetingIdsWithReadAiContent(loadedMeetings.map((meeting) => meeting.id)));
        const meetings = loadedMeetings.map((meeting) => ({ ...meeting, hasReadAiContent: meetingIdsWithReadAi.has(meeting.id) }));
        if (!isCancelled) {
          setStoredLoadState({ status: "ready", meetings, attendance });
        }
      } catch (loadError) {
        if (!isCancelled) {
          setStoredLoadState({ status: "error", error: describeRequestError(loadError, "load your meetings") });
        }
      }
    }
    void loadMeetings();
    return () => {
      isCancelled = true;
    };
  }, [isLiveMode, reloadCount, meetingChangeCount]);

  return { loadState, reloadMeetings, addMeeting, changeMeeting, cancelMeeting, skipMeetingDate };
}
