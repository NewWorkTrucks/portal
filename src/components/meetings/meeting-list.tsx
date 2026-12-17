"use client";

import { Fragment } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import MeetingRow from "@/components/meetings/meeting-row";
import PersonName from "@/components/people/person-name";
import { getCentralToday } from "@/lib/daily-tasks";
import { describeMeetingAudience, getMeetingPeople, getMeetingTiming } from "@/lib/meetings";
import type { Meeting, MeetingDetailsInfo, MeetingListProps, MeetingOccurrence } from "@/types/meeting";

/** A list of the current person's meetings. */
export default function MeetingList({
  occurrences,
  attendance,
  nowTimestamp,
  isDateShown,
  onEdit,
  onConfirm,
  onShowPeople,
  isSavingAttendance,
  onMarkAttended,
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

  /** Names and audience for the details panel of one meeting. */
  function getMeetingDetails(meeting: Meeting): MeetingDetailsInfo {
    return {
      organizerName: getPersonName(meeting.organizerId),
      guestNames: meeting.guestIds.map((guestId) => getPersonName(guestId)),
      audienceText: describeMeetingAudience(meeting, getPersonName(meeting.organizerId), availableBusinesses),
    };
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

  /** Once it has started, on its own day. The database enforces the same rule. */
  function canMarkAttended(occurrence: MeetingOccurrence): boolean {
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
          peopleCount={getMeetingPeople(occurrence.meeting, teamMembers).length}
          isAttended={hasAttended(occurrence, currentUser.id)}
          canMarkAttended={canMarkAttended(occurrence)}
          isOrganizer={occurrence.meeting.organizerId === currentUser.id}
          details={getMeetingDetails(occurrence.meeting)}
          onEdit={onEdit}
          onConfirm={onConfirm}
          onShowPeople={onShowPeople}
          isSavingAttendance={isSavingAttendance}
          onMarkAttended={onMarkAttended}
        />
      ))}
    </ul>
  );
}
