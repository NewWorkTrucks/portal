"use client";

import { CalendarOff, CalendarX2 } from "lucide-react";
import { useEffect, useState } from "react";
import { getMyTodaysMeetings } from "@/api/meetings";
import { useCurrentUser } from "@/components/current-user-provider";
import DashboardLoadErrorPanel from "@/components/dashboard/dashboard-load-error";
import DashboardPanel from "@/components/dashboard/dashboard-panel";
import { useDataMode } from "@/components/data-mode-provider";
import MeetingRow from "@/components/meetings/meeting-row";
import { buildMockTodaysMeetings } from "@/data/mock-meetings";
import { getMeetingTiming } from "@/lib/meetings";
import { describeRequestError } from "@/lib/request-error";
import type { TodaysMeetingsLoadState, TodaysMeetingsResult } from "@/types/meeting";

const CLOCK_TICK_MS = 60_000;

/** The signed-in person's own meetings for today (US-2.1). Meetings never become cards (US-2.2). */
export default function TodaysMeetingsPanel() {
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [loadState, setLoadState] = useState<TodaysMeetingsLoadState>({ status: "loading" });
  // Read after mount: the clock can't be read while the page is prerendered.
  const [nowTimestamp, setNowTimestamp] = useState(0);
  // Bumped to load again: on Retry, and when the person comes back to the tab.
  const [reloadCount, setReloadCount] = useState(0);

  function handleClickRetry() {
    setReloadCount((currentCount) => currentCount + 1);
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadTodaysMeetings() {
      try {
        const result: TodaysMeetingsResult =
          dataMode === "mock"
            ? { status: "ready", meetings: buildMockTodaysMeetings(currentUser.id) }
            : await getMyTodaysMeetings();
        if (!isCancelled) {
          setLoadState(result);
        }
      } catch (loadError) {
        if (!isCancelled) {
          setLoadState({ status: "error", error: describeRequestError(loadError, "load today's meetings") });
        }
      }
    }
    void loadTodaysMeetings();
    return () => {
      isCancelled = true;
    };
  }, [currentUser.id, dataMode, reloadCount]);

  useEffect(() => {
    // Coming back to the tab picks up changed meetings, and the new day's list after midnight.
    function handleWindowFocus() {
      setNowTimestamp(Date.now());
      setReloadCount((currentCount) => currentCount + 1);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is browser-only
    setNowTimestamp(Date.now());
    const clockTimer = setInterval(() => setNowTimestamp(Date.now()), CLOCK_TICK_MS);
    window.addEventListener("focus", handleWindowFocus);
    return () => {
      clearInterval(clockTimer);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  if (loadState.status === "error") {
    return <DashboardLoadErrorPanel error={loadState.error} onRetry={handleClickRetry} />;
  }

  return (
    <DashboardPanel title="Today's meetings" description="Only your own meetings.">
      {loadState.status === "loading" ? (
        <p className="text-sm text-muted-foreground">Loading today&apos;s meetings…</p>
      ) : loadState.status === "not-connected" ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarOff aria-hidden className="size-4 shrink-0" />
          Meetings aren&apos;t connected to the portal yet. Check your calendar for today&apos;s meetings.
        </p>
      ) : loadState.meetings.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarX2 aria-hidden className="size-4 shrink-0" />
          No meetings today.
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-md border">
          {loadState.meetings.map((meeting) => (
            <MeetingRow key={meeting.id} meeting={meeting} timing={getMeetingTiming(meeting, nowTimestamp)} />
          ))}
        </ul>
      )}
    </DashboardPanel>
  );
}
