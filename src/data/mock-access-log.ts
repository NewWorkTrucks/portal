import type { AccessLogRow } from "@/types/access-log";

const HOUR_MS = 60 * 60 * 1000;
const MOCK_IP_ADDRESS = "203.0.113.10";
const MOCK_USER_AGENT = "Sample browser";

function buildMockRow(personName: string, source: AccessLogRow["source"], path: string, occurredAt: string, details: Record<string, unknown> = {}): AccessLogRow {
  return {
    occurredAt,
    personName,
    ipAddress: MOCK_IP_ADDRESS,
    source,
    outcome: "allowed",
    method: source === "page" ? "GET" : "WRITE",
    path,
    userAgent: MOCK_USER_AGENT,
    details,
  };
}

function hoursAgo(hourCount: number): string {
  return new Date(Date.now() - hourCount * HOUR_MS).toISOString();
}

// Kept in this browser tab only, so actions taken in mock mode show up in the access log.
let mockAccessLogRows: AccessLogRow[] | null = null;

/** Sample access log, newest first (US-9.3). Built on first use, so its times are recent. */
export function getMockAccessLogRows(): AccessLogRow[] {
  mockAccessLogRows ??= [
    buildMockRow("Morgan", "proposal-write", "proposals/added-early", hoursAgo(2), {
      proposal_id: "proposal-4",
      reason: "Needed before Friday's audit.",
      skipped_approver_ids: ["member-avery"],
    }),
    buildMockRow("Morgan", "proposal-write", "proposals/approved", hoursAgo(2), { proposal_id: "proposal-4" }),
    buildMockRow("Rowan", "proposal-write", "proposals/proposed", hoursAgo(5), { proposal_id: "proposal-4" }),
    buildMockRow("Sam", "card-write", "kanban/moved", hoursAgo(7)),
    buildMockRow("Avery", "page", "/dashboard", hoursAgo(26)),
  ];
  return mockAccessLogRows;
}

export function addMockProposalAccessLogRow(personName: string, path: string, details: Record<string, unknown>) {
  mockAccessLogRows = [buildMockRow(personName, "proposal-write", path, new Date().toISOString(), details), ...getMockAccessLogRows()];
}
