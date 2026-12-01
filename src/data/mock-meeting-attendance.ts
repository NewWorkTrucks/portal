import { getCentralToday } from "@/lib/daily-tasks";
import type { MeetingAttendance } from "@/types/meeting";

type MockAttendanceRecord = MeetingAttendance & { attendedAt: string };

// Kept in this browser tab only. Today's meetings and Daily Tasks both read it, so they agree.
// Starts with one guest, so an organizer sees who attended.
let mockAttendanceRecords: MockAttendanceRecord[] = [
  { meetingId: "meeting-1", userId: "member-sam", date: getCentralToday(), attendedAt: new Date().toISOString() },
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

export function setMockMeetingAttended(meetingId: string, userId: string, date: string, isAttended: boolean) {
  const otherRecords = mockAttendanceRecords.filter(
    (record) => record.meetingId !== meetingId || record.userId !== userId || record.date !== date,
  );
  mockAttendanceRecords = isAttended
    ? [...otherRecords, { meetingId, userId, date, attendedAt: new Date().toISOString() }]
    : otherRecords;
}
