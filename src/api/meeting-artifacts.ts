import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { MeetingArtifact, MeetingArtifactActionItem, MeetingArtifactTranscriptLine } from "@/types/meeting-artifact";

type MeetingArtifactRow = {
  status: "ready" | "failed";
  summary: string | null;
  key_questions: string[];
  topics: string[];
  action_items: MeetingArtifactActionItem[];
  transcript: MeetingArtifactTranscriptLine[];
  recording_url: string | null;
  recording_url_expires_at: string | null;
};

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  return supabase;
}

/**
 * Read AI content for one occurrence of a meeting (live mode). The database shows it only to the
 * organizer and guests. Null means Read AI hasn't stored anything yet.
 */
export async function getMeetingArtifact(meetingId: string, occurrenceDate: string): Promise<MeetingArtifact | null> {
  const { data, error } = await getSupabase()
    .from("meeting_artifacts")
    .select("status, summary, key_questions, topics, action_items, transcript, recording_url, recording_url_expires_at")
    .eq("meeting_id", meetingId)
    .eq("occurrence_date", occurrenceDate)
    .maybeSingle();
  if (error) {
    throw error;
  }
  if (!data) {
    return null;
  }
  const row = data as MeetingArtifactRow;
  return {
    status: row.status,
    summary: row.summary,
    keyQuestions: row.key_questions,
    topics: row.topics,
    actionItems: row.action_items,
    transcript: row.transcript,
    recordingUrl: row.recording_url,
    recordingUrlExpiresAt: row.recording_url_expires_at,
  };
}

/** The meetings among these IDs that Read AI has stored content for (live mode). */
export async function getMeetingIdsWithReadAiContent(meetingIds: string[]): Promise<string[]> {
  if (meetingIds.length === 0) {
    return [];
  }
  const { data, error } = await getSupabase()
    .from("meeting_artifacts")
    .select("meeting_id")
    .in("meeting_id", meetingIds);
  if (error) {
    throw error;
  }
  return (data as { meeting_id: string }[]).map((row) => row.meeting_id);
}
