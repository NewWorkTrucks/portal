"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import AttendedAvatar from "@/components/meetings/attended-avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getCentralToday } from "@/lib/daily-tasks";
import { formatMeetingDate, getMeetingTiming } from "@/lib/meetings";
import type { MeetingPeopleDialogProps } from "@/types/meeting";

/**
 * Everyone in a meeting, the organizer first. Once the meeting has started, a checkmark shows who
 * marked that they attended. Everyone in the meeting sees the same list.
 */
export default function MeetingPeopleDialog({
  occurrence,
  people,
  attendance,
  nowTimestamp,
  isOpen,
  onOpenChange,
}: MeetingPeopleDialogProps) {
  const { currentUser } = useCurrentUser();

  if (!occurrence) {
    return null;
  }

  const { meeting } = occurrence;
  // Attendance is only loaded for today, and only means something once the meeting has started.
  const isAttendanceShown =
    occurrence.date === getCentralToday(new Date(nowTimestamp)) &&
    getMeetingTiming(occurrence, nowTimestamp) !== "upcoming";
  const attendedPersonIds = new Set(
    attendance
      .filter(
        (attendanceRecord) => attendanceRecord.meetingId === meeting.id && attendanceRecord.date === occurrence.date,
      )
      .map((attendanceRecord) => attendanceRecord.userId),
  );
  const attendedCount = people.filter((person) => attendedPersonIds.has(person.id)).length;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{meeting.title}</DialogTitle>
          <DialogDescription>
            {isAttendanceShown
              ? `${attendedCount} of ${people.length} attended.`
              : `${people.length} ${people.length === 1 ? "person" : "people"}. Attendance shows once it starts on ${formatMeetingDate(occurrence)}.`}
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 flex max-h-80 flex-col divide-y overflow-y-auto px-1">
          {people.map((person) => (
            <li key={person.id} className="flex items-center gap-3 py-2 text-sm">
              <AttendedAvatar name={person.name} isAttended={isAttendanceShown && attendedPersonIds.has(person.id)} />
              <span className="min-w-0 flex-1 break-words">
                {person.name}
                {person.id === currentUser.id && <span className="text-muted-foreground"> (you)</span>}
              </span>
              {person.id === meeting.organizerId && <span className="text-xs text-muted-foreground">Organizer</span>}
              {isAttendanceShown && attendedPersonIds.has(person.id) && <span className="sr-only">Attended</span>}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
