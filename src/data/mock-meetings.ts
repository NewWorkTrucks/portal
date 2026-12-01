import { centralTimeOn } from "@/data/mock-daily-tasks";
import { getCentralToday } from "@/lib/daily-tasks";
import type { Meeting } from "@/types/meeting";

const MOCK_JOIN_URL = "https://meet.example.com/sample";

/** Sample meetings for mock mode. Each person gets only their own; anyone not listed has none. */
export function buildMockTodaysMeetings(personId: string, now: Date = new Date()): Meeting[] {
  const today = getCentralToday(now);
  const meetingsByPersonId: Record<string, Meeting[]> = {
    "member-avery": [
      { id: "meeting-1", title: "Development standup", startsAt: centralTimeOn(today, 9), endsAt: centralTimeOn(today, 9, 15), joinUrl: MOCK_JOIN_URL },
      { id: "meeting-2", title: "Portal revisions with Leadership", startsAt: centralTimeOn(today, 13), endsAt: centralTimeOn(today, 14), joinUrl: MOCK_JOIN_URL },
      { id: "meeting-3", title: "One-on-one with Morgan", startsAt: centralTimeOn(today, 15, 30), endsAt: centralTimeOn(today, 16), joinUrl: null },
    ],
    "member-morgan": [
      { id: "meeting-3", title: "One-on-one with Avery", startsAt: centralTimeOn(today, 15, 30), endsAt: centralTimeOn(today, 16), joinUrl: null },
    ],
    "member-sam": [
      { id: "meeting-1", title: "Development standup", startsAt: centralTimeOn(today, 9), endsAt: centralTimeOn(today, 9, 15), joinUrl: MOCK_JOIN_URL },
    ],
  };
  return meetingsByPersonId[personId] ?? [];
}
