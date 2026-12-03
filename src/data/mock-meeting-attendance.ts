import { getCentralToday } from "@/lib/daily-tasks";
import type { MeetingAttendance } from "@/types/meeting";

type MockAttendanceRecord = MeetingAttendance & { attendedAt: string };

// Kept in this browser tab only. Today's meetings and Daily Tasks both read it, so they agree.
// Starts with one guest, so an organizer sees who attended.
let mockAttendanceRecords: MockAttendanceRecord[] = [
  { meetingId: "meeting-1", userId: "member-sam", date: getCentralToday(), attendedAt: new Date().toISOString() },
  { meetingId: "meeting-2", userId: "member-sam", date: getCentralToday(), attendedAt: new Date().toISOString() },
  { meetingId: "meeting-2", userId: "member-quinn", date: getCentralToday(), attendedAt: new Date().toISOString() },
  { meetingId: "meeting-3", userId: "member-avery", date: getCentralToday(), attendedAt: new Date().toISOString() },
];

/** Everyone's sample attendance. MeetingList shows each person only what the database would. */
export function getMockMeetingAttendance(): MeetingAttendance[] {
  return mockAttendanceRecords;
}

/** When a person marked that they attended, or null when they haven't. */
export function getMockAttendedAt(meetingId: string, userId: string, date: string): string | null {
  return (
    mockAttendanceRecords.find(
      (record) => record.meetingId === meetingId && record.userId === userId && record.date === date,
    )?.attendedAt ?? null
  );
}

/** Keeps the first record, like the database, so marking it again changes nothing. */
export function markMockMeetingAttended(meetingId: string, userId: string, date: string) {
  if (getMockAttendedAt(meetingId, userId, date) === null) {
    mockAttendanceRecords = [
      ...mockAttendanceRecords,
      { meetingId, userId, date, attendedAt: new Date().toISOString() },
    ];
  }
}
