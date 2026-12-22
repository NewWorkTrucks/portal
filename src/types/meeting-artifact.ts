import type { ReactNode } from "react";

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

export type MeetingNotesProps = {
  artifact: MeetingArtifact;
};

export type MeetingDetailDialogProps = {
  title: string;
  /** Null when the meeting was canceled: there are no notes to load. */
  meetingId: string | null;
  /** The occurrence's date, YYYY-MM-DD, US Central. */
  date: string;
  /** What the Details tab shows. */
  detailsContent: ReactNode;
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Where to find a past record's Read AI notes. */
export type PastRecordNotes = {
  meetingId: string;
  hasNotes: boolean;
};
