import { MOCK_TEAM_MEMBERS } from "@/data/mock-team-members";
import { centralTimeOn } from "@/data/mock-daily-tasks";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import type { TeamMember } from "@/types/team";
import type {
  MeetingAttendanceTotal,
  MeetingRecord,
  MeetingRecordFilters,
  MeetingRecordPage,
  MeetingRecordPerson,
} from "@/types/meeting-record";

const MOCK_RECORD_DAY_COUNT = 60;

/** Sample meeting dates for the last 60 days, so the default 30-day range has data to show. */
function buildMockMeetingRecordsForToday(now: Date): MeetingRecord[] {
  const today = getCentralToday(now);
  const nwtMembers = MOCK_TEAM_MEMBERS.filter((member) => member.businessIds.includes("business-nwt"));
  const records: MeetingRecord[] = [];

  for (let daysBack = 1; daysBack <= MOCK_RECORD_DAY_COUNT; daysBack++) {
    const date = addDaysToIsoDate(today, -daysBack);
    records.push(buildMockRecord(`standup-${date}`, "Development standup", date, 9, 9, 15, ["member-avery", "member-sam", "member-quinn"], daysBack));
    if (new Date(`${date}T12:00:00Z`).getUTCDay() === 1) {
      records.push(
        buildMockRecord(`all-hands-${date}`, "NWT all-hands", date, 13, 14, 0, nwtMembers.map((member) => member.id), daysBack),
      );
    }
  }
  return records;
}

/** Sample attendance follows a fixed pattern, so the same data shows on every load. */
function buildMockRecord(
  id: string,
  title: string,
  date: string,
  startHour: number,
  endHour: number,
  endMinute: number,
  personIds: string[],
  daysBack: number,
): MeetingRecord {
  const people: MeetingRecordPerson[] = personIds.map((personId, personIndex) => {
    const member = MOCK_TEAM_MEMBERS.find((teamMember) => teamMember.id === personId);
    const didAttend = (daysBack + personIndex) % 5 !== 0;
    return {
      personId,
      name: member?.name ?? "Someone",
      attendedAt: didAttend ? centralTimeOn(date, startHour, 5) : null,
    };
  });
  return {
    id,
    title,
    date,
    startsAt: centralTimeOn(date, startHour),
    endsAt: centralTimeOn(date, endHour, endMinute),
    people,
  };
}

/** A record shows to the people expected at it, and to admins. Mock mode applies the same rule. */
function canViewMockRecord(record: MeetingRecord, viewer: TeamMember): boolean {
  return viewer.role === "admin" || record.people.some((person) => person.personId === viewer.id);
}

function isInFilterRange(record: MeetingRecord, filters: MeetingRecordFilters): boolean {
  return record.date >= filters.fromDate && record.date <= filters.toDate;
}

function getVisibleMockRecords(viewer: TeamMember, filters: MeetingRecordFilters, now: Date): MeetingRecord[] {
  return buildMockMeetingRecordsForToday(now)
    .filter((record) => canViewMockRecord(record, viewer) && isInFilterRange(record, filters))
    .sort((firstRecord, secondRecord) => secondRecord.date.localeCompare(firstRecord.date) || firstRecord.title.localeCompare(secondRecord.title));
}

/** Sample past records for mock mode, newest first, with the same paging as the database function. */
export function getMockPastMeetingRecords(
  viewer: TeamMember,
  filters: MeetingRecordFilters,
  offset: number,
  limit: number,
  now: Date = new Date(),
): MeetingRecordPage {
  const matchingRecords = getVisibleMockRecords(viewer, filters, now).filter(
    (record) =>
      filters.personIds.length === 0 || record.people.some((person) => filters.personIds.includes(person.personId)),
  );
  return {
    total: matchingRecords.length,
    records: matchingRecords.slice(offset, offset + limit),
  };
}

/** Sample per-person totals for mock mode, counting only the records the viewer can see. */
export function getMockMeetingAttendanceTotals(
  viewer: TeamMember,
  filters: MeetingRecordFilters,
  now: Date = new Date(),
): MeetingAttendanceTotal[] {
  const totalsByPersonId = new Map<string, MeetingAttendanceTotal>();
  for (const record of getVisibleMockRecords(viewer, filters, now)) {
    for (const person of record.people) {
      const total = totalsByPersonId.get(person.personId) ?? {
        personId: person.personId,
        name: person.name,
        expected: 0,
        attended: 0,
      };
      total.expected += 1;
      if (person.attendedAt !== null) {
        total.attended += 1;
      }
      totalsByPersonId.set(person.personId, total);
    }
  }
  return [...totalsByPersonId.values()].sort((first, second) => first.name.localeCompare(second.name));
}
