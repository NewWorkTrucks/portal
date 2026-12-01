import { centralTimeOn } from "@/data/mock-daily-tasks";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import type { Meeting, MeetingAttendance } from "@/types/meeting";

const MOCK_JOIN_URL = "https://meet.example.com/sample";
const MOCK_EVENT_URL = "https://calendar.example.com/sample";
const MOCK_BUSINESS_ID = "business-nwt";

/** Everyone's sample meetings for mock mode. useMeetings shows each person only their own. */
export function buildMockMeetings(now: Date = new Date()): Meeting[] {
  const today = getCentralToday(now);
  const tomorrow = addDaysToIsoDate(today, 1);
  const onlyGuests = { audience: "guests", audienceBusinessId: null } as const;
  const happensOnce = { recurrence: null, skippedDates: [] };
  return [
    { ...onlyGuests, id: "meeting-1", organizerId: "member-avery", title: "Development standup", startsAt: centralTimeOn(today, 9), endsAt: centralTimeOn(today, 9, 15), guestIds: ["member-sam"], joinUrl: MOCK_JOIN_URL, eventUrl: MOCK_EVENT_URL, recurrence: { frequency: "daily", interval: 1, startDate: today }, skippedDates: [] },
    { ...happensOnce, id: "meeting-2", organizerId: "member-jordan", title: "NWT all-hands", startsAt: centralTimeOn(today, 13), endsAt: centralTimeOn(today, 14), audience: "business", audienceBusinessId: MOCK_BUSINESS_ID, guestIds: [], joinUrl: MOCK_JOIN_URL, eventUrl: null },
    { ...onlyGuests, ...happensOnce, id: "meeting-3", organizerId: "member-morgan", title: "Operations one-on-one", startsAt: centralTimeOn(today, 15, 30), endsAt: centralTimeOn(today, 16), guestIds: ["member-avery"], joinUrl: null, eventUrl: null },
    { ...happensOnce, id: "meeting-4", organizerId: "member-morgan", title: "Operations team planning", startsAt: centralTimeOn(tomorrow, 10), endsAt: centralTimeOn(tomorrow, 11), audience: "team", audienceBusinessId: MOCK_BUSINESS_ID, guestIds: [], joinUrl: MOCK_JOIN_URL, eventUrl: null },
  ];
}

/** Sample attendance, so an organizer sees who came. */
export function buildMockMeetingAttendance(now: Date = new Date()): MeetingAttendance[] {
  return [{ meetingId: "meeting-1", userId: "member-sam", date: getCentralToday(now) }];
}
