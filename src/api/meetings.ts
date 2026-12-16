import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { callPortalApi } from "@/lib/portal-api";
import type { MeetingAttendanceRow, MeetingRow } from "@/types/live/rows";
import type { Meeting, MeetingAttendance, MeetingFields } from "@/types/meeting";

const MEETING_COLUMNS =
  "id, organizer_id, title, starts_at, ends_at, guest_ids, audience, audience_business_id, join_url, event_url, recurrence, skipped_dates, google_event_id, external_guest_emails";

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  return supabase;
}

function toMeeting(meetingRow: MeetingRow): Meeting {
  return {
    id: meetingRow.id,
    organizerId: meetingRow.organizer_id,
    title: meetingRow.title,
    startsAt: meetingRow.starts_at,
    endsAt: meetingRow.ends_at,
    guestIds: meetingRow.guest_ids,
    audience: meetingRow.audience,
    audienceBusinessId: meetingRow.audience_business_id,
    joinUrl: meetingRow.join_url,
    eventUrl: meetingRow.event_url,
    recurrence: meetingRow.recurrence,
    skippedDates: meetingRow.skipped_dates,
    googleEventId: meetingRow.google_event_id,
    externalGuestEmails: meetingRow.external_guest_emails,
  };
}

function toMeetingColumns(fields: MeetingFields) {
  return {
    title: fields.title,
    starts_at: fields.startsAt,
    ends_at: fields.endsAt,
    guest_ids: fields.guestIds,
    audience: fields.audience,
    audience_business_id: fields.audienceBusinessId,
    join_url: fields.joinUrl,
    event_url: fields.eventUrl,
    recurrence: fields.recurrence,
  };
}

/**
 * The signed-in person's meetings that repeat or end after `endsAfter` (live mode). Repeats that have
 * ended are included too. The database returns only meetings they're in (US-2.1).
 * This is the only place meetings are read from, so another source such as Read AI can return the
 * same `Meeting` objects without changing the dashboard box (US-2.3).
 */
export async function getMyMeetings(endsAfter: string): Promise<Meeting[]> {
  const { data, error } = await getSupabase()
    .from("meetings")
    .select(MEETING_COLUMNS)
    .or(`recurrence.not.is.null,ends_at.gt."${endsAfter}"`)
    .order("starts_at");
  if (error) {
    throw error;
  }
  return (data as MeetingRow[]).map(toMeeting);
}

/** Adds a meeting. The database makes the signed-in person its organizer. */
export async function addMeeting(fields: MeetingFields): Promise<Meeting> {
  const { data, error } = await getSupabase()
    .from("meetings")
    .insert(toMeetingColumns(fields))
    .select(MEETING_COLUMNS)
    .single();
  if (error) {
    throw error;
  }
  return toMeeting(data as MeetingRow);
}

/** Changes a meeting. Only its organizer can. */
export async function changeMeeting(meetingId: string, fields: MeetingFields): Promise<Meeting> {
  const { data, error } = await getSupabase()
    .from("meetings")
    .update(toMeetingColumns(fields))
    .eq("id", meetingId)
    .select(MEETING_COLUMNS)
    .single();
  if (error) {
    throw error;
  }
  return toMeeting(data as MeetingRow);
}

/**
 * Who marked that they attended on a date (live mode). The database returns the person's own, and
 * everyone's for meetings they organize.
 */
export async function getMeetingAttendance(date: string): Promise<MeetingAttendance[]> {
  const { data, error } = await getSupabase()
    .from("meeting_attendance")
    .select("meeting_id, user_id, meeting_date")
    .eq("meeting_date", date)
    .order("attended_at");
  if (error) {
    throw error;
  }
  return (data as MeetingAttendanceRow[]).map((attendanceRow) => ({
    meetingId: attendanceRow.meeting_id,
    userId: attendanceRow.user_id,
    date: attendanceRow.meeting_date,
  }));
}

/** Marks that the signed-in person attended today's meeting, once it has started. The database refuses to undo it. */
export async function markMeetingAttended(meetingId: string, date: string): Promise<void> {
  const { error } = await getSupabase().rpc("meeting_set_attended", {
    p_meeting_id: meetingId,
    p_date: date,
    p_is_attended: true,
  });
  if (error) {
    throw error;
  }
}

/** Skips one date of a repeating meeting for everyone. Only its organizer can, before that date's meeting ends. */
export async function skipMeetingDate(meetingId: string, date: string): Promise<void> {
  const { error } = await getSupabase().rpc("meeting_skip_date", { p_meeting_id: meetingId, p_date: date });
  if (error) {
    throw error;
  }
}

/** Cancels a meeting and all its dates, which deletes it for everyone. Only its organizer can. */
export async function cancelMeeting(meetingId: string): Promise<void> {
  const { error } = await getSupabase().from("meetings").delete().eq("id", meetingId).select("id").single();
  if (error) {
    throw error;
  }
}

/**
 * Fills a meeting from a Google Calendar event (live mode). The server checks the caller is the
 * organizer and reads the event with their Google connection.
 */
export async function linkMeetingCalendarEvent(meetingId: string, eventUrl: string): Promise<void> {
  await callPortalApi(`/meetings/${encodeURIComponent(meetingId)}/calendar-link`, {
    method: "POST",
    body: { eventUrl },
  });
}
