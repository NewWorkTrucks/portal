import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { MeetingRow } from "@/types/live/rows";
import type { Meeting, MeetingFields } from "@/types/meeting";

const MEETING_COLUMNS = "id, organizer_id, title, starts_at, ends_at, guest_ids, join_url";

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
    joinUrl: meetingRow.join_url,
  };
}

function toMeetingColumns(fields: MeetingFields) {
  return {
    title: fields.title,
    starts_at: fields.startsAt,
    ends_at: fields.endsAt,
    guest_ids: fields.guestIds,
    join_url: fields.joinUrl,
  };
}

/**
 * The signed-in person's meetings that end after `endsAfter`, earliest first (live mode). The
 * database returns only meetings they organize or are a guest of (US-2.1).
 * This is the only place meetings are read from, so another source such as Read AI can return the
 * same `Meeting` objects without changing the dashboard box (US-2.3).
 */
export async function getMyMeetings(endsAfter: string): Promise<Meeting[]> {
  const { data, error } = await getSupabase()
    .from("meetings")
    .select(MEETING_COLUMNS)
    .gt("ends_at", endsAfter)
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

/** Cancels a meeting, which deletes it for everyone. Only its organizer can. */
export async function cancelMeeting(meetingId: string): Promise<void> {
  const { error } = await getSupabase().from("meetings").delete().eq("id", meetingId).select("id").single();
  if (error) {
    throw error;
  }
}
