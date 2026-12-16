// MOCK DATA: remove before merging to dev. Sample calendar details, Read AI content and connection
// status for mock mode. Live mode never reads this file.
import { centralTimeOn } from "@/data/mock-daily-tasks";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import type { IntegrationKind, IntegrationStatuses } from "@/api/google-calendar";
import type { MeetingArtifact } from "@/types/meeting-artifact";

const MOCK_MEETING_ID_WITH_READ_AI_CONTENT = "meeting-1";

/** The fields a Google Calendar event fills in, for the mock "linked" meeting. */
export function getMockCalendarEventFields(now: Date = new Date()) {
  const tomorrow = addDaysToIsoDate(getCentralToday(now), 1);
  return {
    title: "Weekly ops sync (from Google Calendar)",
    startsAt: centralTimeOn(tomorrow, 10),
    endsAt: centralTimeOn(tomorrow, 10, 30),
    joinUrl: "https://meet.example.com/mock-ops-sync",
    googleEventId: "mock-google-event-1",
    externalGuestEmails: ["dan@client.example.com"],
  };
}

/** Read AI content for the mock meeting that has finished. */
export function getMockMeetingArtifact(meetingId: string): MeetingArtifact | null {
  if (meetingId !== MOCK_MEETING_ID_WITH_READ_AI_CONTENT) {
    return null;
  }
  return {
    status: "ready",
    summary: "Agreed to move the release to Thursday. Ben will confirm vendor timing by Wednesday.",
    keyQuestions: ["Who signs off on the budget?"],
    topics: ["Release", "Vendor", "Budget"],
    actionItems: [{ text: "Confirm vendor timing", owner: "Ben" }],
    transcript: [
      { speaker: "Ben", startMs: 42000, endMs: 48000, text: "I'll confirm the vendor timing by Wednesday." },
      { speaker: "Ana", startMs: 190000, endMs: 196000, text: "Vendor sign-off moves to Thursday, then." },
    ],
    recordingUrl: "https://recordings.example.com/mock-standup.mp4",
    recordingUrlExpiresAt: null,
  };
}

export function getMockMeetingIdsWithReadAiContent(): string[] {
  return [MOCK_MEETING_ID_WITH_READ_AI_CONTENT];
}

const mockIntegrationStatuses: IntegrationStatuses = {
  google: { status: "connected", email: "you@example.com" },
  readAi: { status: "not_connected", email: null },
};

export function getMockIntegrationStatuses(): IntegrationStatuses {
  return { ...mockIntegrationStatuses };
}

/** Mock connect and disconnect, so the Connections page can be tried without a sign-in. */
export function setMockIntegrationConnected(kind: IntegrationKind, isConnected: boolean): void {
  mockIntegrationStatuses[kind] = isConnected
    ? { status: "connected", email: kind === "google" ? "you@example.com" : "you@example.com" }
    : { status: "not_connected", email: null };
}
