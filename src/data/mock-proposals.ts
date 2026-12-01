import type { Proposal, ProposalEvent } from "@/types/proposal";

const MOCK_PROPOSAL_DEFAULTS = {
  businessId: "business-nwt",
  priority: "medium",
  dueDate: null,
  estimatedTurnaround: null,
  approverIds: ["member-morgan", "member-avery"],
  version: 1,
  taskId: null,
} as const;

/** Sample proposals for mock mode (US-3.9): one waiting for Avery, one for Morgan, and one sent back to Rowan. */
export const MOCK_PROPOSALS: Proposal[] = [
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-1", proposedById: "member-sam", title: "New intake form", description: "One form for every new truck, instead of three.", status: "pending", currentStep: 1, createdAt: "2026-11-20T14:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-2", proposedById: "member-quinn", title: "Parts checklist", description: "A short checklist before each build.", status: "pending", currentStep: 0, createdAt: "2026-11-20T13:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-3", proposedById: "member-rowan", title: "Lot signs", description: "Clear signs for each row.", status: "changes-requested", currentStep: 0, createdAt: "2026-11-19T15:00:00Z" },
];

function buildMockEvent(
  proposalId: string,
  sequenceNumber: number,
  action: ProposalEvent["action"],
  actorId: string,
  note: string,
  occurredAt: string,
): ProposalEvent {
  return { id: `${proposalId}-event-${sequenceNumber}`, proposalId, sequenceNumber, action, actorId, note, version: 1, details: {}, occurredAt };
}

export const MOCK_PROPOSAL_EVENTS: Record<string, ProposalEvent[]> = {
  "proposal-1": [
    buildMockEvent("proposal-1", 1, "proposed", "member-sam", "", "2026-11-20T14:00:00Z"),
    buildMockEvent("proposal-1", 2, "approved", "member-morgan", "This will save us time.", "2026-11-20T16:00:00Z"),
  ],
  "proposal-2": [buildMockEvent("proposal-2", 1, "proposed", "member-quinn", "", "2026-11-20T13:00:00Z")],
  "proposal-3": [
    buildMockEvent("proposal-3", 1, "proposed", "member-rowan", "", "2026-11-19T15:00:00Z"),
    buildMockEvent("proposal-3", 2, "changes-requested", "member-morgan", "Add the cost for each sign.", "2026-11-19T17:00:00Z"),
  ],
};
