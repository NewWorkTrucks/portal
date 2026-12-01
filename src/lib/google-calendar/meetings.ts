import { getCentralToday } from "@/lib/daily-tasks";
import type { GoogleCalendarEvent } from "@/types/google-calendar";
import type { Meeting } from "@/types/meeting";

/**
 * The events that count as meetings on a US Central day, earliest first. A meeting has a start time,
 * has guests or a video link, overlaps that day, and wasn't declined by the person.
 */
export function getMeetingsOnDay(events: readonly GoogleCalendarEvent[], day: string): Meeting[] {
  return events
    .flatMap((event) => {
      const meeting = toMeeting(event);
      return meeting && isOnDay(meeting, day) ? [meeting] : [];
    })
    .sort((firstMeeting, secondMeeting) => Date.parse(firstMeeting.startsAt) - Date.parse(secondMeeting.startsAt));
}

function toMeeting(event: GoogleCalendarEvent): Meeting | null {
  // All-day events have no dateTime.
  if (!event.start?.dateTime || !event.end?.dateTime) {
    return null;
  }
  const attendees = event.attendees ?? [];
  if (attendees.some((attendee) => attendee.self && attendee.responseStatus === "declined")) {
    return null;
  }
  const joinUrl = getJoinUrl(event);
  // A block with no guests and no call link is the person's own time, not a meeting.
  if (attendees.length === 0 && !joinUrl) {
    return null;
  }
  return {
    id: event.id,
    title: event.summary?.trim() || "(No title)",
    startsAt: event.start.dateTime,
    endsAt: event.end.dateTime,
    joinUrl,
  };
}

/** The video link, only if it's https: whoever created the event chose it. */
function getJoinUrl(event: GoogleCalendarEvent): string | null {
  const videoEntryPoint = event.conferenceData?.entryPoints?.find(
    (entryPoint) => entryPoint.entryPointType === "video",
  );
  const candidateUrl = event.hangoutLink ?? videoEntryPoint?.uri;
  return candidateUrl && URL.canParse(candidateUrl) && new URL(candidateUrl).protocol === "https:"
    ? candidateUrl
    : null;
}

function isOnDay(meeting: Meeting, day: string): boolean {
  const startTimestamp = Date.parse(meeting.startsAt);
  // A meeting that ends exactly at midnight isn't on the next day.
  const lastMomentTimestamp = Math.max(startTimestamp, Date.parse(meeting.endsAt) - 1);
  return (
    getCentralToday(new Date(startTimestamp)) <= day && getCentralToday(new Date(lastMomentTimestamp)) >= day
  );
}
