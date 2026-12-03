import { ACCESS_LOG_SESSION_GAP_MINUTES, ACCESS_LOG_SOURCE_TYPES } from "@/constants/access-log";
import { WORKDAY_TIME_ZONE } from "@/constants/time-zone";
import { getCentralToday } from "@/lib/daily-tasks";
import type { AccessLogEntry, AccessLogFilterValues, AccessLogSession } from "@/types/access-log";

const SESSION_GAP_MS = ACCESS_LOG_SESSION_GAP_MINUTES * 60 * 1000;

const SESSION_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: WORKDAY_TIME_ZONE,
  timeZoneName: "short",
});

const ENTRY_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: WORKDAY_TIME_ZONE,
});

/** "Dec 3, 1:02:14 PM", US Central like the session times above the entries. */
export function formatEntryTime(isoTimestamp: string): string {
  return ENTRY_TIME_FORMATTER.format(new Date(isoTimestamp));
}

/** "Dec 2, 2:05 – 2:41 PM CST", or one time when a session is a single moment. */
export function formatSessionTimes(session: AccessLogSession): string {
  return SESSION_TIME_FORMATTER.formatRange(new Date(session.startedAt), new Date(session.endedAt));
}

function countLabel(count: number, singular: string, plural: string): string | null {
  return count > 0 ? `${count} ${count === 1 ? singular : plural}` : null;
}

/** "1 sign-in · 4 pages · 6 changes · 9 opened", leaving out what there's none of. */
export function describeSessionActivity(session: AccessLogSession): string {
  return [
    countLabel(session.signInCount, "sign-in", "sign-ins"),
    countLabel(session.pageCount, "page", "pages"),
    countLabel(session.changeCount, "change", "changes"),
    countLabel(session.openedCount, "opened", "opened"),
    countLabel(session.blockedCount, "blocked on a phone", "blocked on a phone"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Where an entry's card or proposal can be opened. The page it opens decides whether you can see it. */
export function getAccessLogItemHref(entry: AccessLogEntry): string | null {
  const { task_id: taskId, proposal_id: proposalId } = entry.details;
  if (typeof proposalId === "string") {
    return `/proposals?proposal=${encodeURIComponent(proposalId)}`;
  }
  return typeof taskId === "string" ? `/kanban?task=${encodeURIComponent(taskId)}` : null;
}

function compareNewestFirst(firstEntry: AccessLogEntry, secondEntry: AccessLogEntry): number {
  return Date.parse(secondEntry.occurredAt) - Date.parse(firstEntry.occurredAt) || secondEntry.id - firstEntry.id;
}

// The rest mirrors the database for mock mode; live mode gets filtered, grouped results from it.

export function filterAccessLogEntries(entries: AccessLogEntry[], filters: AccessLogFilterValues): AccessLogEntry[] {
  const personIds = new Set(filters.people.map((person) => person.userId));
  return entries
    .filter((entry) => {
      const centralDate = getCentralToday(new Date(entry.occurredAt));
      return (
        centralDate >= filters.fromDate &&
        centralDate <= filters.toDate &&
        (personIds.size === 0 || (entry.userId !== null && personIds.has(entry.userId))) &&
        (!filters.type || ACCESS_LOG_SOURCE_TYPES[entry.source] === filters.type)
      );
    })
    .sort(compareNewestFirst);
}

function toSession(sessionEntries: AccessLogEntry[]): AccessLogSession {
  const newestEntry = sessionEntries[0];
  const oldestEntry = sessionEntries[sessionEntries.length - 1];
  const countOfType = (type: string) =>
    sessionEntries.filter((entry) => ACCESS_LOG_SOURCE_TYPES[entry.source] === type).length;
  return {
    userId: newestEntry.userId,
    personName: newestEntry.personName,
    ipAddress: newestEntry.ipAddress,
    startedAt: oldestEntry.occurredAt,
    endedAt: newestEntry.occurredAt,
    firstId: oldestEntry.id,
    lastId: newestEntry.id,
    entryCount: sessionEntries.length,
    pageCount: countOfType("pages"),
    changeCount: countOfType("changes"),
    openedCount: countOfType("opened"),
    signInCount: countOfType("sign-ins"),
    blockedCount: sessionEntries.filter((entry) => entry.outcome === "blocked-phone").length,
  };
}

export function isSameVisitor(entry: AccessLogEntry, session: AccessLogSession): boolean {
  return entry.userId === session.userId && entry.ipAddress === session.ipAddress;
}

/** Newest session first. Entries must already be newest first. */
export function groupIntoSessions(entries: AccessLogEntry[]): AccessLogSession[] {
  const openSessions = new Map<string, AccessLogEntry[]>();
  const sessions: AccessLogEntry[][] = [];
  for (const entry of entries) {
    const visitorKey = `${entry.userId}|${entry.ipAddress}`;
    const openSession = openSessions.get(visitorKey);
    const oldestOpenEntry = openSession?.[openSession.length - 1];
    if (openSession && oldestOpenEntry && Date.parse(oldestOpenEntry.occurredAt) - Date.parse(entry.occurredAt) <= SESSION_GAP_MS) {
      openSession.push(entry);
    } else {
      const nextSession = [entry];
      openSessions.set(visitorKey, nextSession);
      sessions.push(nextSession);
    }
  }
  return sessions.map(toSession);
}
