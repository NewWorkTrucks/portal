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
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-1", ticketLabel: "NWT-41", proposedById: "member-sam", title: "New intake form", description: "One form for every new truck, instead of three.", status: "pending", currentStep: 1, createdAt: "2026-11-20T14:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-2", ticketLabel: "NWT-42", proposedById: "member-quinn", title: "Parts checklist", description: "A short checklist before each build.", status: "pending", currentStep: 0, createdAt: "2026-11-20T13:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-3", ticketLabel: "NWT-43", proposedById: "member-rowan", title: "Lot signs", description: "Clear signs for each row.", status: "changes-requested", currentStep: 0, createdAt: "2026-11-19T15:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: ["member-morgan", "member-jordan", "member-avery"], id: "proposal-6", ticketLabel: "NWT-46", proposedById: "member-rowan", title: "Gate badges", description: "Visitor badges printed at the gate, not at the office.", status: "pending", currentStep: 0, createdAt: "2026-12-02T09:00:00Z" },
  // Sam's proposal goes to Morgan only, so Avery sees it only as an admin.
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: ["member-morgan"], id: "proposal-5", ticketLabel: "NWT-45", proposedById: "member-sam", title: "Dock schedule", description: "Book the loading docks by the hour, not by the morning.", status: "pending", currentStep: 0, createdAt: "2026-12-01T12:00:00Z" },
  // Morgan added this one without waiting for Avery.
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-4", ticketLabel: "NWT-44", proposedById: "member-rowan", title: "Audit binder", description: "Gather the audit paperwork in one place.", status: "approved", currentStep: 0, createdAt: "2026-11-20T12:00:00Z" },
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
  "proposal-4": [
    buildMockEvent("proposal-4", 1, "proposed", "member-rowan", "", "2026-11-20T12:00:00Z"),
    buildMockEvent("proposal-4", 2, "approved", "member-morgan", "", "2026-11-20T17:00:00Z"),
    {
      ...buildMockEvent("proposal-4", 3, "added-to-board", "member-morgan", "Needed before Friday's audit.", "2026-11-20T17:00:00Z"),
      details: { ownerId: "member-rowan", skippedApproverIds: ["member-avery"] },
    },
  ],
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
