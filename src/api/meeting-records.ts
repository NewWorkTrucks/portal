import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { MeetingAttendanceTotal, MeetingRecordFilters, MeetingRecordPage } from "@/types/meeting-record";

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  return supabase;
}

/**
 * Past meeting dates the signed-in person can see (live mode). The database decides who sees each
 * record and the filters only narrow it, so changing a filter here can't reveal more.
 */
export async function getPastMeetingRecords(
  filters: MeetingRecordFilters,
  offset: number,
  limit: number,
): Promise<MeetingRecordPage> {
  const { data, error } = await getSupabase().rpc("meeting_past_records", {
    p_from: filters.fromDate,
    p_to: filters.toDate,
    p_person_ids: filters.personIds.length > 0 ? filters.personIds : null,
    p_offset: offset,
    p_limit: limit,
  });
  if (error) {
    throw error;
  }
  return data as MeetingRecordPage;
}

/** Per-person expected and attended counts for the date range (live mode). */
export async function getMeetingAttendanceTotals(fromDate: string, toDate: string): Promise<MeetingAttendanceTotal[]> {
  const { data, error } = await getSupabase().rpc("meeting_attendance_totals", {
    p_from: fromDate,
    p_to: toDate,
  });
  if (error) {
    throw error;
  }
  return data as MeetingAttendanceTotal[];
}
