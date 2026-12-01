"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import MeetingRow from "@/components/meetings/meeting-row";
import { getMeetingTiming } from "@/lib/meetings";
import type { Meeting, MeetingListProps } from "@/types/meeting";

/** A list of the current person's meetings. */
export default function MeetingList({
  meetings,
  nowTimestamp,
  isDateShown,
  onEdit,
  onCancelMeeting,
}: MeetingListProps) {
  const { currentUser, teamMembers } = useCurrentUser();

  function getPeopleNames(meeting: Meeting): string[] {
    return [meeting.organizerId, ...meeting.guestIds].map((personId) =>
      personId === currentUser.id
        ? "You"
        : (teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone"),
    );
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {meetings.map((meeting) => (
        <MeetingRow
          key={meeting.id}
          meeting={meeting}
          timing={getMeetingTiming(meeting, nowTimestamp)}
          isDateShown={isDateShown}
          peopleNames={getPeopleNames(meeting)}
          isOrganizer={meeting.organizerId === currentUser.id}
          onEdit={onEdit}
          onCancelMeeting={onCancelMeeting}
        />
      ))}
    </ul>
  );
}
