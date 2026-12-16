import { WORKDAY_TIME_ZONE } from "@/constants/time-zone";
import { getCentralToday } from "@/lib/daily-tasks";
import { isInReportingLine } from "@/lib/kanban-permissions";
import type { Business } from "@/types/business";
import type {
  Meeting,
  MeetingAudienceOption,
  MeetingAudienceValue,
  MeetingFields,
  MeetingFormValues,
  MeetingOccurrence,
  MeetingTiming,
} from "@/types/meeting";
import type { TeamMember } from "@/types/team";

const GOOGLE_CALENDAR_EVENT_URL = "https://calendar.google.com/calendar/render";
// Standard time first: when clocks go back, a repeated time means its second occurrence, as in the database.
const CENTRAL_UTC_OFFSETS = ["-06:00", "-05:00"];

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
export function formatMeetingTime(occurrence: MeetingOccurrence): string {
  return MEETING_TIME_FORMATTER.formatRange(new Date(occurrence.startsAt), new Date(occurrence.endsAt));
}

/** "Thu, Dec 3", US Central. */
export function formatMeetingDate(occurrence: MeetingOccurrence): string {
  return MEETING_DATE_FORMATTER.format(new Date(occurrence.startsAt));
}

export function getMeetingTiming(occurrence: MeetingOccurrence, nowTimestamp: number): MeetingTiming {
  if (nowTimestamp >= new Date(occurrence.endsAt).getTime()) {
    return "ended";
  }
  return nowTimestamp >= new Date(occurrence.startsAt).getTime() ? "now" : "upcoming";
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

/** The US Central time of day, "14:30". */
export function getCentralTimeOfDay(isoTimestamp: string): string {
  return TIME_INPUT_FORMATTER.format(new Date(isoTimestamp));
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

/**
 * Whether a person is in a meeting. Mirrors kanban_private.is_in_meeting except for feature flags;
 * mock mode uses it, and live mode gets only the person's meetings from the database.
 */
export function isInMeeting(meeting: Meeting, person: TeamMember, teamMembers: TeamMember[]): boolean {
  if (meeting.organizerId === person.id || meeting.guestIds.includes(person.id)) {
    return true;
  }
  if (!meeting.audienceBusinessId || !person.businessIds.includes(meeting.audienceBusinessId)) {
    return false;
  }
  const organizer = teamMembers.find((teamMember) => teamMember.id === meeting.organizerId);
  return meeting.audience === "business" || Boolean(organizer && isInReportingLine(organizer, person, teamMembers));
}

/** Everyone in a meeting: the organizer first, then the rest alphabetically. */
export function getMeetingPeople(meeting: Meeting, teamMembers: TeamMember[]): TeamMember[] {
  return teamMembers
    .filter((teamMember) => isInMeeting(meeting, teamMember, teamMembers))
    .sort((firstPerson, secondPerson) => {
      if (firstPerson.id === meeting.organizerId || secondPerson.id === meeting.organizerId) {
        return firstPerson.id === meeting.organizerId ? -1 : 1;
      }
      return firstPerson.name.localeCompare(secondPerson.name);
    });
}

/** Who an important meeting includes, e.g. "Everyone in NWT" or "Your team in NWT". Null when it's only guests. */
export function describeMeetingAudience(meeting: Meeting, organizerName: string, businesses: Business[]): string | null {
  if (meeting.audience === "guests") {
    return null;
  }
  const businessName =
    businesses.find((business) => business.id === meeting.audienceBusinessId)?.shortName ?? "the business";
  if (meeting.audience === "business") {
    return `Everyone in ${businessName}`;
  }
  return `${organizerName === "You" ? "Your" : `${organizerName}'s`} team in ${businessName}`;
}

/**
 * Who the meeting can be for. Department heads and admins can also choose the current business or
 * their team in it. A meeting being edited keeps its own choice, which may be another business.
 * The database enforces who can save each one.
 */
export function getMeetingAudienceOptions(
  currentUser: TeamMember,
  currentBusiness: Business,
  businesses: Business[],
  isMeetingsOn: (businessId: string) => boolean,
  meeting: Meeting | null,
): MeetingAudienceOption[] {
  const importantBusinessIds = new Set<string>();
  if (currentUser.role !== "member" && isMeetingsOn(currentBusiness.id)) {
    importantBusinessIds.add(currentBusiness.id);
  }
  if (meeting?.audienceBusinessId) {
    importantBusinessIds.add(meeting.audienceBusinessId);
  }
  return [
    { value: "guests", label: "Only the guests I choose" },
    ...[...importantBusinessIds].flatMap((businessId): MeetingAudienceOption[] => {
      const businessName = businesses.find((business) => business.id === businessId)?.shortName ?? "that business";
      return [
        { value: `business:${businessId}`, label: `Important: everyone in ${businessName}` },
        { value: `team:${businessId}`, label: `Important: my team in ${businessName}` },
      ];
    }),
  ];
}

export function getMeetingAudienceValue(meeting: Meeting): MeetingAudienceValue {
  return meeting.audience === "guests" ? "guests" : `${meeting.audience}:${meeting.audienceBusinessId}`;
}

export function parseMeetingAudienceValue(
  audienceValue: MeetingAudienceValue,
): Pick<MeetingFields, "audience" | "audienceBusinessId"> {
  const [audience, audienceBusinessId] = audienceValue.split(":");
  return audience === "business" || audience === "team"
    ? { audience, audienceBusinessId }
    : { audience: "guests", audienceBusinessId: null };
}

/**
 * Starting values for the form. For a repeating meeting, pass it as it continues from today
 * (getMeetingFrom). Guests who can no longer be invited are left out, so saving removes them.
 */
export function getMeetingFormValues(
  meeting: Meeting | null,
  invitablePeople: readonly TeamMember[],
): MeetingFormValues {
  if (!meeting) {
    return {
      title: "",
      date: getCentralToday(),
      startTime: "",
      endTime: "",
      recurrence: null,
      audience: "guests",
      guestIds: [],
      joinUrl: "",
      eventUrl: "",
    };
  }
  return {
    title: meeting.title,
    date: getCentralToday(new Date(meeting.startsAt)),
    startTime: getCentralTimeOfDay(meeting.startsAt),
    endTime: getCentralTimeOfDay(meeting.endsAt),
    recurrence: meeting.recurrence,
    audience: getMeetingAudienceValue(meeting),
    guestIds: meeting.guestIds.filter((guestId) => invitablePeople.some((person) => person.id === guestId)),
    joinUrl: meeting.joinUrl ?? "",
    eventUrl: meeting.eventUrl ?? "",
  };
}

/** Whether a link is a Google Calendar event link, which can fill in a meeting. */
export function isGoogleCalendarEventLink(url: string): boolean {
  if (!isHttpsUrl(url.trim())) {
    return false;
  }
  const linkUrl = new URL(url.trim());
  const isGoogleHost = linkUrl.hostname === "google.com" || linkUrl.hostname.endsWith(".google.com");
  return isGoogleHost && linkUrl.searchParams.has("eid");
}

export function isHttpsUrl(url: string): boolean {
  return /^https:\/\/\S+$/.test(url) && URL.canParse(url);
}

/**
 * A link that opens Google Calendar with the meeting filled in, for the person to save. The portal
 * gets no access to their calendar. Guests are left out, so no one's email address is put in the link.
 */
export function getAddToGoogleCalendarUrl(meeting: MeetingFields, calendarRule: string | null): string {
  const googleCalendarUrl = new URL(GOOGLE_CALENDAR_EVENT_URL);
  googleCalendarUrl.search = new URLSearchParams({
    action: "TEMPLATE",
    text: meeting.title,
    dates: `${toGoogleCalendarTime(meeting.startsAt)}/${toGoogleCalendarTime(meeting.endsAt)}`,
    ctz: WORKDAY_TIME_ZONE,
    ...(meeting.joinUrl && { location: meeting.joinUrl }),
    ...(calendarRule && { recur: calendarRule }),
  }).toString();
  return googleCalendarUrl.toString();
}

/** "20261203T150000Z". */
function toGoogleCalendarTime(isoTimestamp: string): string {
  return new Date(isoTimestamp).toISOString().replace(/[-:]|\.\d{3}/g, "");
}
