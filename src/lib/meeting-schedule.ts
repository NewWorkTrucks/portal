import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import { getIsoWeekday } from "@/lib/kanban-recurrence";
import { getCentralTimestamp, getCentralTimeOfDay, getStartOfCentralToday } from "@/lib/meetings";
import type { KanbanIsoWeekday, KanbanRecurrenceRule } from "@/types/kanban-recurrence";
import type { Meeting, MeetingOccurrence, MeetingOccurrencesByDay } from "@/types/meeting";

// Which dates a meeting happens on. Mirrors meeting_occurs_on, meeting_start_on and
// recurrence_occurs_on in the database, which decide Daily Tasks. Change them together.

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const DAYS_PER_YEAR = 366;
// The longest wait for a yearly February 29, across a skipped leap year such as 2100.
const MIN_SEARCH_YEARS = 8;

const RRULE_WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

function getDayNumber(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`) / DAY_MS;
}

function getWeekOfMonth(isoDate: string): number {
  return Math.ceil(Number(isoDate.slice(8, 10)) / DAYS_PER_WEEK);
}

/** Whether a rule includes a date, ignoring when it ends. */
export function doesRuleOccurOn(rule: KanbanRecurrenceRule, date: string): boolean {
  const { startDate, interval } = rule;
  if (date < startDate) {
    return false;
  }
  const [year, month, day] = date.split("-").map(Number);
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);

  switch (rule.frequency) {
    case "daily":
      return (getDayNumber(date) - getDayNumber(startDate)) % interval === 0;
    case "weekly": {
      const mondayNumber = getDayNumber(date) - getIsoWeekday(date);
      const startMondayNumber = getDayNumber(startDate) - getIsoWeekday(startDate);
      return (
        Boolean(rule.weekdays?.includes(getIsoWeekday(date))) &&
        ((mondayNumber - startMondayNumber) / DAYS_PER_WEEK) % interval === 0
      );
    }
    case "monthly": {
      const monthOffset = (year - startYear) * MONTHS_PER_YEAR + (month - startMonth);
      if (monthOffset % interval !== 0) {
        return false;
      }
      // Months without that date, such as the 31st, are skipped.
      return rule.monthlyBy === "weekday-of-month"
        ? getIsoWeekday(date) === getIsoWeekday(startDate) && getWeekOfMonth(date) === getWeekOfMonth(startDate)
        : day === startDay;
    }
    case "yearly":
      return (year - startYear) % interval === 0 && month === startMonth && day === startDay;
  }
}

/** A meeting's time on a date, whether or not it happens that day. */
function buildOccurrence(meeting: Meeting, date: string): MeetingOccurrence {
  if (!meeting.recurrence) {
    return { meeting, date, startsAt: meeting.startsAt, endsAt: meeting.endsAt };
  }
  const timeOfDay = getCentralTimeOfDay(meeting.startsAt);
  // When clocks skip that time, it starts an hour later, as in the database.
  const startsAt = getCentralTimestamp(date, timeOfDay) ?? new Date(`${date}T${timeOfDay}:00-06:00`).toISOString();
  const durationMs = Date.parse(meeting.endsAt) - Date.parse(meeting.startsAt);
  return { meeting, date, startsAt, endsAt: new Date(Date.parse(startsAt) + durationMs).toISOString() };
}

/** A meeting's first date on or after `fromDate`, or null when there are no more. */
export function getNextOccurrence(meeting: Meeting, fromDate: string): MeetingOccurrence | null {
  const firstDate = getCentralToday(new Date(meeting.startsAt));
  const rule = meeting.recurrence;
  if (!rule) {
    return firstDate >= fromDate ? buildOccurrence(meeting, firstDate) : null;
  }

  const searchYears = Math.max(rule.interval, MIN_SEARCH_YEARS) * (meeting.skippedDates.length + 1);
  const lastDate = addDaysToIsoDate(fromDate > firstDate ? fromDate : firstDate, searchYears * DAYS_PER_YEAR);
  // "After N times" counts every date from the first, including skipped ones.
  let occurrenceCount = 0;
  let date = rule.endsAfterCount || fromDate < firstDate ? firstDate : fromDate;
  for (; date <= lastDate; date = addDaysToIsoDate(date, 1)) {
    if (rule.endsOn && date > rule.endsOn) {
      return null;
    }
    if (!doesRuleOccurOn(rule, date)) {
      continue;
    }
    occurrenceCount += 1;
    if (rule.endsAfterCount && occurrenceCount > rule.endsAfterCount) {
      return null;
    }
    if (date >= fromDate && !meeting.skippedDates.includes(date)) {
      return buildOccurrence(meeting, date);
    }
  }
  return null;
}

/** Today's meetings, and each meeting's next date after today, both earliest first. */
export function getOccurrencesByDay(meetings: readonly Meeting[], now: Date): MeetingOccurrencesByDay {
  const today = getCentralToday(now);
  const tomorrow = addDaysToIsoDate(today, 1);
  const startOfToday = Date.parse(getStartOfCentralToday(now));
  const todaysOccurrences: MeetingOccurrence[] = [];
  const laterOccurrences: MeetingOccurrence[] = [];

  for (const meeting of meetings) {
    // A one-time meeting that started yesterday can still be going after midnight.
    const isStillGoing =
      !meeting.recurrence &&
      getCentralToday(new Date(meeting.startsAt)) < today &&
      Date.parse(meeting.endsAt) > startOfToday;
    const firstOccurrence = isStillGoing
      ? buildOccurrence(meeting, getCentralToday(new Date(meeting.startsAt)))
      : getNextOccurrence(meeting, today);
    if (firstOccurrence && firstOccurrence.date <= today) {
      todaysOccurrences.push(firstOccurrence);
    }
    const laterOccurrence = isStillGoing ? null : getNextOccurrence(meeting, tomorrow);
    if (laterOccurrence) {
      laterOccurrences.push(laterOccurrence);
    }
  }

  const compareStart = (first: MeetingOccurrence, second: MeetingOccurrence) =>
    Date.parse(first.startsAt) - Date.parse(second.startsAt);
  return { today: todaysOccurrences.sort(compareStart), later: laterOccurrences.sort(compareStart) };
}

/**
 * The meeting as it continues from `fromDate`, leaving out earlier dates. Its repeat starts at the
 * next date, so "every 2 weeks" keeps its rhythm, and "after N times" becomes how many are left.
 */
export function getMeetingFrom(meeting: Meeting, fromDate: string): Meeting {
  const nextOccurrence = getNextOccurrence(meeting, fromDate);
  const rule = meeting.recurrence;
  if (!rule || !nextOccurrence) {
    return meeting;
  }
  let earlierCount = 0;
  for (let date = rule.startDate; date < nextOccurrence.date; date = addDaysToIsoDate(date, 1)) {
    if (doesRuleOccurOn(rule, date)) {
      earlierCount += 1;
    }
  }
  return {
    ...meeting,
    startsAt: nextOccurrence.startsAt,
    endsAt: nextOccurrence.endsAt,
    recurrence: {
      ...rule,
      startDate: nextOccurrence.date,
      endsAfterCount: rule.endsAfterCount ? rule.endsAfterCount - earlierCount : null,
    },
  };
}

/** Moves a repeat to a new first date. A weekly repeat on only the old date's weekday follows the new one. */
export function moveRuleToDate(rule: KanbanRecurrenceRule, date: string): KanbanRecurrenceRule {
  const isOnlyOnOldWeekday =
    rule.frequency === "weekly" &&
    rule.weekdays?.length === 1 &&
    rule.weekdays[0] === getIsoWeekday(rule.startDate);
  return { ...rule, startDate: date, ...(isOnlyOnOldWeekday ? { weekdays: [getIsoWeekday(date)] } : {}) };
}

/** A repeat in the calendar format Google Calendar reads (RFC 5545). Leaves out skipped dates. */
export function getCalendarRule(rule: KanbanRecurrenceRule): string {
  const ruleParts = [`FREQ=${rule.frequency.toUpperCase()}`, `INTERVAL=${rule.interval}`];
  const getWeekdayCode = (weekday: KanbanIsoWeekday) => RRULE_WEEKDAYS[weekday - 1];
  if (rule.frequency === "weekly") {
    ruleParts.push("WKST=MO", `BYDAY=${(rule.weekdays ?? []).map(getWeekdayCode).join(",")}`);
  }
  if (rule.frequency === "monthly") {
    ruleParts.push(
      rule.monthlyBy === "weekday-of-month"
        ? `BYDAY=${getWeekOfMonth(rule.startDate)}${getWeekdayCode(getIsoWeekday(rule.startDate))}`
        : `BYMONTHDAY=${Number(rule.startDate.slice(8, 10))}`,
    );
  }
  const lastMoment = rule.endsOn ? getCentralTimestamp(rule.endsOn, "23:59") : null;
  if (lastMoment) {
    ruleParts.push(`UNTIL=${lastMoment.replace(/[-:]|\.\d{3}/g, "")}`);
  } else if (rule.endsAfterCount) {
    ruleParts.push(`COUNT=${rule.endsAfterCount}`);
  }
  return `RRULE:${ruleParts.join(";")}`;
}
