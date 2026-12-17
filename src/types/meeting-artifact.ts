import type { MeetingDetailsInfo, MeetingOccurrence } from "@/types/meeting";

/** One line of a Read AI transcript. */
export type MeetingArtifactTranscriptLine = {
  speaker: string;
  startMs: number;
  endMs: number;
  text: string;
};

export type MeetingArtifactActionItem = {
  text: string;
  owner: string | null;
};

/** What Read AI stored for one meeting occurrence. Missing means Read AI hasn't finished it. */
export type MeetingArtifact = {
  status: "ready" | "failed";
  summary: string | null;
  keyQuestions: string[];
  topics: string[];
  actionItems: MeetingArtifactActionItem[];
  transcript: MeetingArtifactTranscriptLine[];
  recordingUrl: string | null;
  /** ISO timestamp. After this time the recording link no longer plays. */
  recordingUrlExpiresAt: string | null;
};

export type MeetingDetailDialogProps = {
  /** The occurrence to show: its meeting, and the date whose details and Read AI content to load. */
  occurrence: MeetingOccurrence;
  details: MeetingDetailsInfo;
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
};
