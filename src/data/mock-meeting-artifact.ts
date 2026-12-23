import type { MeetingArtifact } from "@/types/meeting-artifact";

const MOCK_STANDUP_ARTIFACT: MeetingArtifact = {
  status: "ready",
  summary:
    "The team went through open cards. The supplier quote is still waiting on a signature.\n\nSam will call the supplier today, and Avery will update the board once the quote is back.",
  keyQuestions: ["Who follows up with the supplier?", "When is the quote due?"],
  topics: [
    "The supplier quote is waiting on their signature.",
    "Sam will call the supplier today.",
    "Avery will update the board once the quote is signed.",
    "Cards with no due date get one before Friday.",
    "The shop needs the parts order by next week.",
    "Friday's wrap-up moves to 2 PM.",
    "New hires get board access on their first day.",
  ],
  actionItems: [
    { text: "Call the supplier about the signed quote", owner: "Sam" },
    { text: "Avery: Update the board once the quote is back", owner: null },
    { text: "Avery: Add due dates to the open cards", owner: null },
    { text: "Send the parts list to the shop", owner: null },
  ],
  // Out of order on purpose: the transcript tab sorts it.
  transcript: [
    { speaker: "Sam", startMs: 11000, endMs: 17000, text: "It's still waiting on their signature." },
    { speaker: "Sam", startMs: 17000, endMs: 21000, text: "I'll call them this afternoon." },
    { speaker: "Avery", startMs: 4000, endMs: 9000, text: "Let's start with the supplier quote." },
  ],
  recordingUrl: null,
  recordingUrlExpiresAt: null,
};

/** Sample Read AI notes for mock data mode: the past standups have them, other meetings don't. */
export function getMockMeetingArtifact(meetingId: string): MeetingArtifact | null {
  return meetingId.startsWith("standup-") ? MOCK_STANDUP_ARTIFACT : null;
}
