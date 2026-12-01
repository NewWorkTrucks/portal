"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import MeetingRow from "@/components/meetings/meeting-row";
import { describeMeetingAudience, getMeetingTiming } from "@/lib/meetings";
import type { Meeting, MeetingListProps, MeetingOccurrence } from "@/types/meeting";

/** A list of the current person's meetings. */
export default function MeetingList({
  occurrences,
  attendance,
  nowTimestamp,
  isDateShown,
  onEdit,
  onConfirm,
}: MeetingListProps) {
  const { currentUser, teamMembers, availableBusinesses } = useCurrentUser();

  function getPersonName(personId: string): string {
    return personId === currentUser.id
      ? "You"
      : (teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone");
  }

  function getPeopleText(meeting: Meeting): string {
    const organizerName = getPersonName(meeting.organizerId);
    const audienceText = describeMeetingAudience(meeting, organizerName, availableBusinesses);
    return [organizerName, ...(audienceText ? [audienceText] : []), ...meeting.guestIds.map(getPersonName)].join(", ");
  }

  function getAttendedNames(occurrence: MeetingOccurrence): string[] {
    if (occurrence.meeting.organizerId !== currentUser.id) {
      return [];
    }
    return attendance
      .filter(
        (attendanceRecord) =>
          attendanceRecord.meetingId === occurrence.meeting.id &&
          attendanceRecord.date === occurrence.date &&
          attendanceRecord.userId !== currentUser.id,
      )
      .map((attendanceRecord) => getPersonName(attendanceRecord.userId));
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {occurrences.map((occurrence) => (
        <MeetingRow
          key={occurrence.meeting.id}
          occurrence={occurrence}
          timing={getMeetingTiming(occurrence, nowTimestamp)}
          isDateShown={isDateShown}
          peopleText={getPeopleText(occurrence.meeting)}
          attendedNames={getAttendedNames(occurrence)}
          isOrganizer={occurrence.meeting.organizerId === currentUser.id}
          onEdit={onEdit}
          onConfirm={onConfirm}
        />
      ))}
    </ul>
  );
}
