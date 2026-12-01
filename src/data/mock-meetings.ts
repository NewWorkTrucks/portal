import { centralTimeOn } from "@/data/mock-daily-tasks";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import type { Meeting } from "@/types/meeting";

const MOCK_JOIN_URL = "https://meet.example.com/sample";

/** Everyone's sample meetings for mock mode. useMeetings shows each person only their own. */
export function buildMockMeetings(now: Date = new Date()): Meeting[] {
  const today = getCentralToday(now);
  const tomorrow = addDaysToIsoDate(today, 1);
  return [
    { id: "meeting-1", organizerId: "member-avery", title: "Development standup", startsAt: centralTimeOn(today, 9), endsAt: centralTimeOn(today, 9, 15), guestIds: ["member-sam"], joinUrl: MOCK_JOIN_URL },
    { id: "meeting-2", organizerId: "member-jordan", title: "Portal revisions with Leadership", startsAt: centralTimeOn(today, 13), endsAt: centralTimeOn(today, 14), guestIds: ["member-avery"], joinUrl: MOCK_JOIN_URL },
    { id: "meeting-3", organizerId: "member-morgan", title: "Operations one-on-one", startsAt: centralTimeOn(today, 15, 30), endsAt: centralTimeOn(today, 16), guestIds: ["member-avery"], joinUrl: null },
    { id: "meeting-4", organizerId: "member-avery", title: "Sprint planning", startsAt: centralTimeOn(tomorrow, 10), endsAt: centralTimeOn(tomorrow, 11), guestIds: ["member-sam", "member-morgan"], joinUrl: MOCK_JOIN_URL },
  ];
}
