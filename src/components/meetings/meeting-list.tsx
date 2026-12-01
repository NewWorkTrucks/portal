"use client";

import { Fragment } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import MeetingRow from "@/components/meetings/meeting-row";
import PersonName from "@/components/people/person-name";
import { getCentralToday } from "@/lib/daily-tasks";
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
  isSavingAttendance,
  onSetAttended,
}: MeetingListProps) {
  const { currentUser, teamMembers, availableBusinesses } = useCurrentUser();

  function getPersonName(personId: string): string {
    return personId === currentUser.id
      ? "You"
      : (teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone");
  }

  /** "you" stays plain text; everyone else opens a preview. */
  function renderPerson(personId: string, selfLabel: string) {
    return personId === currentUser.id ? (
      selfLabel
    ) : (
      <PersonName name={getPersonName(personId)} personId={personId} />
    );
  }

  /** "Organized by Avery · Everyone in NWT, Sam", or only the organizer when there's no one else. */
  function renderPeople(meeting: Meeting) {
    const audienceText = describeMeetingAudience(meeting, getPersonName(meeting.organizerId), availableBusinesses);

    return (
      <>
        Organized by {renderPerson(meeting.organizerId, "you")}
        {(audienceText || meeting.guestIds.length > 0) && " · "}
        {audienceText}
        {meeting.guestIds.map((guestId, guestIndex) => (
          <Fragment key={guestId}>
            {(audienceText || guestIndex > 0) && ", "}
            {renderPerson(guestId, "You")}
          </Fragment>
        ))}
      </>
    );
  }

  function hasAttended(occurrence: MeetingOccurrence, personId: string): boolean {
    return attendance.some(
      (attendanceRecord) =>
        attendanceRecord.meetingId === occurrence.meeting.id &&
        attendanceRecord.date === occurrence.date &&
        attendanceRecord.userId === personId,
    );
  }

  /** "You" first. Only the organizer sees other people, as in the database. */
  function getAttendedNames(occurrence: MeetingOccurrence): string[] {
    const otherNames =
      occurrence.meeting.organizerId === currentUser.id
        ? attendance
            .filter(
              (attendanceRecord) =>
                attendanceRecord.meetingId === occurrence.meeting.id &&
                attendanceRecord.date === occurrence.date &&
                attendanceRecord.userId !== currentUser.id,
            )
            .map((attendanceRecord) => getPersonName(attendanceRecord.userId))
        : [];
    return [...(hasAttended(occurrence, currentUser.id) ? ["You"] : []), ...otherNames];
  }

  /** Once it has started, on its own day. The database enforces the same rule. */
  function canSetAttended(occurrence: MeetingOccurrence): boolean {
    return (
      occurrence.date === getCentralToday(new Date(nowTimestamp)) &&
      getMeetingTiming(occurrence, nowTimestamp) !== "upcoming"
    );
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {occurrences.map((occurrence) => (
        <MeetingRow
          key={occurrence.meeting.id}
          occurrence={occurrence}
          timing={getMeetingTiming(occurrence, nowTimestamp)}
          isDateShown={isDateShown}
          people={renderPeople(occurrence.meeting)}
          attendedNames={getAttendedNames(occurrence)}
          isAttended={hasAttended(occurrence, currentUser.id)}
          canSetAttended={canSetAttended(occurrence)}
          isOrganizer={occurrence.meeting.organizerId === currentUser.id}
          onEdit={onEdit}
          onConfirm={onConfirm}
          isSavingAttendance={isSavingAttendance}
          onSetAttended={onSetAttended}
        />
      ))}
    </ul>
  );
}
