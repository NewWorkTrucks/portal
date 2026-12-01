import { WORKDAY_TIME_ZONE } from "@/constants/time-zone";
import type { Meeting, MeetingTiming } from "@/types/meeting";

const MEETING_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: WORKDAY_TIME_ZONE,
});

/** "9:30 – 10:00 AM", US Central. */
export function formatMeetingTime(meeting: Meeting): string {
  return MEETING_TIME_FORMATTER.formatRange(new Date(meeting.startsAt), new Date(meeting.endsAt));
}

export function getMeetingTiming(meeting: Meeting, nowTimestamp: number): MeetingTiming {
  if (nowTimestamp >= new Date(meeting.endsAt).getTime()) {
    return "ended";
  }
  return nowTimestamp >= new Date(meeting.startsAt).getTime() ? "now" : "upcoming";
}
