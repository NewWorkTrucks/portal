"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMeeting as addMeetingRequest,
  cancelMeeting as cancelMeetingRequest,
  changeMeeting as changeMeetingRequest,
  getMyMeetings,
} from "@/api/meetings";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { buildMockMeetings } from "@/data/mock-meetings";
import { getStartOfCentralToday } from "@/lib/meetings";
import { describeRequestError } from "@/lib/request-error";
import type { Meeting, MeetingFields, MeetingsLoadState, MeetingsState } from "@/types/meeting";

/**
 * The current person's meetings from today on (US-2.1). In live mode the database enforces who sees
 * and changes each one. Mock mode applies the same rule in this browser tab only.
 */
export function useMeetings(): MeetingsState {
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [storedLoadState, setStoredLoadState] = useState<MeetingsLoadState>({ status: "loading" });
  // Bumped to load again.
  const [reloadCount, setReloadCount] = useState(0);

  const isLiveMode = dataMode === "live";

  const loadState = useMemo((): MeetingsLoadState => {
    if (storedLoadState.status !== "ready") {
      return storedLoadState;
    }
    // Live mode already has only the person's own meetings. Mock mode holds everyone's.
    const ownMeetings = storedLoadState.meetings.filter(
      (meeting) => meeting.organizerId === currentUser.id || meeting.guestIds.includes(currentUser.id),
    );
    return { status: "ready", meetings: ownMeetings };
  }, [storedLoadState, currentUser.id]);

  function reloadMeetings() {
    setReloadCount((currentCount) => currentCount + 1);
  }

  function updateStoredMeetings(getNextMeetings: (meetings: Meeting[]) => Meeting[]) {
    setStoredLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { status: "ready", meetings: getNextMeetings(previousLoadState.meetings) }
        : previousLoadState,
    );
  }

  async function addMeeting(fields: MeetingFields) {
    const addedMeeting: Meeting = isLiveMode
      ? await addMeetingRequest(fields)
      : { ...fields, id: crypto.randomUUID(), organizerId: currentUser.id };
    updateStoredMeetings((meetings) => [...meetings, addedMeeting]);
    if (isLiveMode) {
      // A load that started before the save could finish after it and hide the new meeting.
      reloadMeetings();
    }
  }

  async function changeMeeting(meetingId: string, fields: MeetingFields) {
    const savedMeeting = isLiveMode ? await changeMeetingRequest(meetingId, fields) : null;
    updateStoredMeetings((meetings) =>
      meetings.map((meeting) => (meeting.id === meetingId ? (savedMeeting ?? { ...meeting, ...fields }) : meeting)),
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

  useEffect(() => {
    let isCancelled = false;
    async function loadMeetings() {
      try {
        if (!isLiveMode) {
          // Keep changes made in this tab when the list reloads.
          setStoredLoadState((previousLoadState) =>
            previousLoadState.status === "ready" ? previousLoadState : { status: "ready", meetings: buildMockMeetings() },
          );
          return;
        }
        const meetings = await getMyMeetings(getStartOfCentralToday());
        if (!isCancelled) {
          setStoredLoadState({ status: "ready", meetings });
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
  }, [isLiveMode, reloadCount]);

  return { loadState, reloadMeetings, addMeeting, changeMeeting, cancelMeeting };
}
