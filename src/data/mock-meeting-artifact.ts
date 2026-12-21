import type { MeetingArtifact } from "@/types/meeting-artifact";

const MOCK_STANDUP_ARTIFACT: MeetingArtifact = {
  status: "ready",
  summary: "The team went through open cards. The supplier quote is still waiting on a signature.",
  keyQuestions: ["Who follows up with the supplier?"],
  topics: ["Supplier quote", "Board review"],
  actionItems: [{ text: "Call the supplier about the signed quote", owner: "Sam" }],
  transcript: [
    { speaker: "Avery", startMs: 4000, endMs: 9000, text: "Let's start with the supplier quote." },
    { speaker: "Sam", startMs: 11000, endMs: 17000, text: "It's still waiting on their signature. I'll call them." },
  ],
  recordingUrl: null,
  recordingUrlExpiresAt: null,
};

/** Sample Read AI notes for mock data mode: the past standups have them, other meetings don't. */
export function getMockMeetingArtifact(meetingId: string): MeetingArtifact | null {
  return meetingId.startsWith("standup-") ? MOCK_STANDUP_ARTIFACT : null;
}
