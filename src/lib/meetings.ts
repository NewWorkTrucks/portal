import { WORKDAY_TIME_ZONE } from "@/constants/time-zone";
import { getCentralToday } from "@/lib/daily-tasks";
import type { Meeting, MeetingFields, MeetingFormValues, MeetingsByDay, MeetingTiming } from "@/types/meeting";
import type { TeamMember } from "@/types/team";

const GOOGLE_CALENDAR_EVENT_URL = "https://calendar.google.com/calendar/render";
// Daylight time first: when clocks go back, a repeated time means its first occurrence.
const CENTRAL_UTC_OFFSETS = ["-05:00", "-06:00"];

const MEETING_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: WORKDAY_TIME_ZONE,
});

const MEETING_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: WORKDAY_TIME_ZONE,
});

const TIME_INPUT_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: WORKDAY_TIME_ZONE,
});

/** "9:30 – 10:00 AM", US Central. */
export function formatMeetingTime(meeting: Meeting): string {
  return MEETING_TIME_FORMATTER.formatRange(new Date(meeting.startsAt), new Date(meeting.endsAt));
}

/** "Thu, Dec 3", US Central. */
export function formatMeetingDate(meeting: Meeting): string {
  return MEETING_DATE_FORMATTER.format(new Date(meeting.startsAt));
}

export function getMeetingTiming(meeting: Meeting, nowTimestamp: number): MeetingTiming {
  if (nowTimestamp >= new Date(meeting.endsAt).getTime()) {
    return "ended";
  }
  return nowTimestamp >= new Date(meeting.startsAt).getTime() ? "now" : "upcoming";
}

/**
 * The moment a US Central date and time (YYYY-MM-DD, HH:MM) happens, or null when it doesn't exist:
 * it isn't a real date or time, or clocks skip it when daylight saving starts.
 */
export function getCentralTimestamp(date: string, time: string): string | null {
  for (const utcOffset of CENTRAL_UTC_OFFSETS) {
    const moment = new Date(`${date}T${time}:00${utcOffset}`);
    if (
      !Number.isNaN(moment.getTime()) &&
      getCentralToday(moment) === date &&
      TIME_INPUT_FORMATTER.format(moment) === time
    ) {
      return moment.toISOString();
    }
  }
  return null;
}

/** Midnight today, US Central. Daylight saving changes at 2 AM, so midnight always exists. */
export function getStartOfCentralToday(now: Date = new Date()): string {
  return getCentralTimestamp(getCentralToday(now), "00:00") ?? now.toISOString();
}

/** Splits meetings into today's and later ones, earliest first, leaving out those that ended before today. */
export function splitMeetingsByDay(meetings: readonly Meeting[], now: Date): MeetingsByDay {
  const today = getCentralToday(now);
  const startOfToday = new Date(getStartOfCentralToday(now)).getTime();
  const currentMeetings = meetings
    .filter((meeting) => new Date(meeting.endsAt).getTime() > startOfToday)
    .sort((firstMeeting, secondMeeting) => Date.parse(firstMeeting.startsAt) - Date.parse(secondMeeting.startsAt));
  return {
    today: currentMeetings.filter((meeting) => getCentralToday(new Date(meeting.startsAt)) <= today),
    later: currentMeetings.filter((meeting) => getCentralToday(new Date(meeting.startsAt)) > today),
  };
}

/**
 * Everyone else who shares a business that has meetings on with the person (E4-2). The database
 * enforces the same rule.
 */
export function getInvitablePeople(
  teamMembers: readonly TeamMember[],
  organizer: TeamMember,
  isMeetingsOn: (businessId: string) => boolean,
): TeamMember[] {
  const meetingBusinessIds = organizer.businessIds.filter(isMeetingsOn);
  return teamMembers.filter(
    (teamMember) =>
      teamMember.id !== organizer.id &&
      teamMember.businessIds.some((businessId) => meetingBusinessIds.includes(businessId)),
  );
}

/** Starting values for the form. Guests who can no longer be invited are left out, so saving removes them. */
export function getMeetingFormValues(
  meeting: Meeting | null,
  invitablePeople: readonly TeamMember[],
): MeetingFormValues {
  if (!meeting) {
    return { title: "", date: getCentralToday(), startTime: "", endTime: "", guestIds: [], joinUrl: "" };
  }
  return {
    title: meeting.title,
    date: getCentralToday(new Date(meeting.startsAt)),
    startTime: TIME_INPUT_FORMATTER.format(new Date(meeting.startsAt)),
    endTime: TIME_INPUT_FORMATTER.format(new Date(meeting.endsAt)),
    guestIds: meeting.guestIds.filter((guestId) => invitablePeople.some((person) => person.id === guestId)),
    joinUrl: meeting.joinUrl ?? "",
  };
}

export function isHttpsUrl(url: string): boolean {
  return /^https:\/\/\S+$/.test(url) && URL.canParse(url);
}

/**
 * A link that opens Google Calendar with the meeting filled in, for the person to save. The portal
 * gets no access to their calendar. Guests are left out, so no one's email address is put in the link.
 */
export function getAddToGoogleCalendarUrl(meeting: MeetingFields): string {
  const googleCalendarUrl = new URL(GOOGLE_CALENDAR_EVENT_URL);
  googleCalendarUrl.search = new URLSearchParams({
    action: "TEMPLATE",
    text: meeting.title,
    dates: `${toGoogleCalendarTime(meeting.startsAt)}/${toGoogleCalendarTime(meeting.endsAt)}`,
    ctz: WORKDAY_TIME_ZONE,
    ...(meeting.joinUrl && { location: meeting.joinUrl }),
  }).toString();
  return googleCalendarUrl.toString();
}

/** "20261203T150000Z". */
function toGoogleCalendarTime(isoTimestamp: string): string {
  return new Date(isoTimestamp).toISOString().replace(/[-:]|\.\d{3}/g, "");
}
