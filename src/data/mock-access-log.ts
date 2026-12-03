import { ACCESS_LOG_SESSIONS_PER_PAGE, ACTIVITY_EVENT_ENTRIES } from "@/constants/access-log";
import { MOCK_KANBAN_TASKS } from "@/data/mock-kanban-tasks";
import { MOCK_PROPOSALS } from "@/data/mock-proposals";
import { filterAccessLogEntries, groupIntoSessions, isSameVisitor } from "@/lib/access-log";
import type { AccessLogEntry, AccessLogReader, AccessLogSource, ActivityEvent } from "@/types/access-log";

const MINUTE_MS = 60 * 1000;
const MOCK_USER_AGENT = "Sample browser";
// Enough short visits over the last days to fill a second page.
const OLDER_VISIT_COUNT = 110;
const OLDER_VISIT_SPACING_MINUTES = 70;

type MockPerson = { userId: string | null; name: string; ipAddress: string };

const AVERY: MockPerson = { userId: "member-avery", name: "Avery", ipAddress: "203.0.113.5" };
const MORGAN: MockPerson = { userId: "member-morgan", name: "Morgan", ipAddress: "203.0.113.10" };
const SAM: MockPerson = { userId: "member-sam", name: "Sam", ipAddress: "198.51.100.4" };
const ROWAN: MockPerson = { userId: "member-rowan", name: "Rowan", ipAddress: "198.51.100.9" };
const SIGNED_OUT: MockPerson = { userId: null, name: "", ipAddress: "192.0.2.20" };

// Kept in this browser tab only, so what you do in mock mode shows up in the access log.
let mockEntries: AccessLogEntry[] | null = null;
let nextMockId = 1;

function buildMockEntry(
  person: MockPerson,
  source: AccessLogSource,
  path: string,
  occurredAt: number,
  details: Record<string, unknown> = {},
  outcome: AccessLogEntry["outcome"] = "allowed",
): AccessLogEntry {
  const methodBySource: Partial<Record<AccessLogSource, string>> = { page: "GET", opened: "VIEW", "sign-in": "AUTH" };
  return {
    id: nextMockId++,
    occurredAt: new Date(occurredAt).toISOString(),
    userId: person.userId,
    personName: person.name,
    ipAddress: person.ipAddress,
    source,
    outcome,
    method: methodBySource[source] ?? "WRITE",
    path,
    userAgent: MOCK_USER_AGENT,
    details,
  };
}

/** Built on first use, so its times are recent. */
function getMockEntries(): AccessLogEntry[] {
  if (mockEntries) {
    return mockEntries;
  }
  const minutesAgo = (minutes: number) => Date.now() - minutes * MINUTE_MS;
  const olderVisits = Array.from({ length: OLDER_VISIT_COUNT }, (_unused, visitIndex) =>
    buildMockEntry(
      [SAM, ROWAN, MORGAN][visitIndex % 3],
      "page",
      ["/kanban", "/dashboard", "/proposals"][visitIndex % 3],
      minutesAgo(600 + visitIndex * OLDER_VISIT_SPACING_MINUTES),
    ),
  );
  mockEntries = [
    ...olderVisits,
    buildMockEntry(SAM, "sign-in", "auth/signed-in", minutesAgo(340)),
    buildMockEntry(SAM, "page", "/kanban", minutesAgo(339)),
    buildMockEntry(SAM, "opened", "opened/card", minutesAgo(334), { task_id: "task-1" }),
    buildMockEntry(SAM, "card-write", "kanban/moved", minutesAgo(330), { task_id: "task-1" }),
    buildMockEntry(SAM, "change", "meetings/attended", minutesAgo(322), { meeting_id: "meeting-1" }),
    buildMockEntry(SAM, "sign-in", "auth/signed-out", minutesAgo(318)),
    buildMockEntry(ROWAN, "proposal-write", "proposals/proposed", minutesAgo(300), { proposal_id: "proposal-4" }),
    buildMockEntry(SIGNED_OUT, "page", "/kanban", minutesAgo(200), {}, "blocked-phone"),
    buildMockEntry(MORGAN, "page", "/proposals", minutesAgo(131)),
    buildMockEntry(MORGAN, "opened", "opened/proposal", minutesAgo(130), { proposal_id: "proposal-4" }),
    buildMockEntry(MORGAN, "proposal-write", "proposals/approved", minutesAgo(125), { proposal_id: "proposal-4" }),
    buildMockEntry(MORGAN, "proposal-write", "proposals/added-early", minutesAgo(125), {
      proposal_id: "proposal-4",
      reason: "Needed before Friday's audit.",
      skipped_approver_ids: ["member-avery"],
    }),
    buildMockEntry(MORGAN, "opened", "opened/file", minutesAgo(118), { attachment_id: "attachment-1", task_id: "task-5" }),
    buildMockEntry(MORGAN, "opened", "downloaded/file", minutesAgo(117), { attachment_id: "attachment-1", task_id: "task-5" }),
    buildMockEntry(ROWAN, "card-write", "kanban/daily-update", minutesAgo(90), { task_id: "task-2" }),
    buildMockEntry(ROWAN, "card-write", "kanban/attached", minutesAgo(88), { task_id: "task-2" }),
    buildMockEntry(ROWAN, "proposal-write", "proposals/edited", minutesAgo(86), { proposal_id: "proposal-9" }),
    buildMockEntry(ROWAN, "change", "board/saved-view-added", minutesAgo(84), { saved_view_id: "saved-view-sample" }),
    buildMockEntry(AVERY, "proposal-write", "proposals/approved", minutesAgo(52), { proposal_id: "proposal-10" }),
    buildMockEntry(AVERY, "change", "meetings/date-skipped", minutesAgo(50), { meeting_id: "meeting-5" }),
    buildMockEntry(AVERY, "opened", "exported/access-log", minutesAgo(48)),
    buildMockEntry(AVERY, "change", "settings/feature-changed", minutesAgo(45), { business_id: "business-nwt", feature: "meetings", is_enabled: true }),
    buildMockEntry(AVERY, "change", "mention-groups/member-added", minutesAgo(40), { mention_group_id: "group-leadership" }),
  ];
  return mockEntries;
}

type MockActor = { id: string; name: string };

/** Adds something done in this tab. It uses the sample person's address, so it joins their session. */
export function addMockAccessLogEntry(actor: MockActor, source: AccessLogSource, path: string, details: Record<string, unknown> = {}) {
  const entries = getMockEntries();
  const knownPerson = [AVERY, MORGAN, SAM, ROWAN].find((person) => person.userId === actor.id);
  const person: MockPerson = knownPerson ?? { userId: actor.id, name: actor.name, ipAddress: AVERY.ipAddress };
  mockEntries = [...entries, buildMockEntry(person, source, path, Date.now(), details)];
}

export function addMockActivityEvent(actor: MockActor, event: ActivityEvent, itemId?: string) {
  const { source, path, itemKey } = ACTIVITY_EVENT_ENTRIES[event];
  addMockAccessLogEntry(actor, source, path, itemKey && itemId ? { [itemKey]: itemId } : {});
}

export const MOCK_ACCESS_LOG_READER: AccessLogReader = {
  async getSessions(filters, pageNumber) {
    const entries = filterAccessLogEntries(getMockEntries(), filters);
    const sessions = groupIntoSessions(entries);
    const firstIndex = (pageNumber - 1) * ACCESS_LOG_SESSIONS_PER_PAGE;
    return {
      sessionCount: sessions.length,
      entryCount: entries.length,
      sessions: sessions.slice(firstIndex, firstIndex + ACCESS_LOG_SESSIONS_PER_PAGE),
    };
  },
  async getEntries(filters, { session, before, limit }) {
    const entries = filterAccessLogEntries(getMockEntries(), filters).filter(
      (entry) =>
        !session ||
        (isSameVisitor(entry, session) && entry.occurredAt >= session.startedAt && entry.occurredAt <= session.endedAt),
    );
    const startIndex = before ? entries.findIndex((entry) => entry.id === before.id) + 1 : 0;
    return entries.slice(startIndex, startIndex + limit);
  },
  async getPeople(fromDate, toDate) {
    const entries = filterAccessLogEntries(getMockEntries(), { fromDate, toDate, people: [], type: "" });
    const nameById = new Map(entries.flatMap((entry) => (entry.userId ? [[entry.userId, entry.personName] as const] : [])));
    return [...nameById]
      .map(([userId, name]) => ({ userId, name }))
      .sort((firstPerson, secondPerson) => firstPerson.name.localeCompare(secondPerson.name));
  },
  async getTicketLabels() {
    return Object.fromEntries([...MOCK_KANBAN_TASKS, ...MOCK_PROPOSALS].map((item) => [item.id, item.ticketLabel]));
  },
};
