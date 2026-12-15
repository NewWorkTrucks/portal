import type { Proposal, ProposalEvent } from "@/types/proposal";

const MOCK_PROPOSAL_DEFAULTS = {
  businessId: "business-nwt",
  priority: "medium",
  dueDate: null,
  estimatedTurnaround: null,
  approverIds: ["member-morgan", "member-avery"],
  approversAssignedById: null,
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
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-7", ticketLabel: "NWT-47", proposedById: "member-sam", title: "Shift handover notes", description: "One note per shift, so the next crew knows what's open.", status: "declined", currentStep: 0, createdAt: "2026-11-24T10:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-8", ticketLabel: "NWT-48", proposedById: "member-quinn", title: "Tool crib log", description: "Log each tool that goes out and comes back.", status: "withdrawn", currentStep: 0, createdAt: "2026-11-25T11:00:00Z" },
  // Edited after Morgan asked for changes, so it's back with Morgan at step one, at version 2.
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: [...MOCK_PROPOSAL_DEFAULTS.approverIds], id: "proposal-9", ticketLabel: "NWT-49", proposedById: "member-rowan", title: "Forklift training", description: "Certify two more operators by the end of the month. Trainer: Dana from the supplier.", status: "pending", currentStep: 0, version: 2, createdAt: "2026-11-27T09:00:00Z" },
  // Avery approved for Morgan (away this week), so it now waits for Jordan.
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: ["member-morgan", "member-jordan"], id: "proposal-10", ticketLabel: "NWT-50", proposedById: "member-sam", title: "Cold storage", description: "Rent the spare cold room for the summer stock.", status: "pending", currentStep: 1, createdAt: "2026-12-02T15:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, approverIds: ["member-riley", "member-jordan"], approversAssignedById: "member-avery", id: "proposal-13", ticketLabel: "NWT-51", proposedById: "member-sam", title: "Customer survey", description: "A two-question survey after every delivery. Riley's team owns customer feedback.", status: "pending", currentStep: 0, createdAt: "2026-12-04T09:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, businessId: "business-verilot", approverIds: ["member-avery"], id: "proposal-11", ticketLabel: "VIM-1", proposedById: "member-rowan", title: "Quote template", description: "One quote template for every Verilot customer.", status: "pending", currentStep: 0, createdAt: "2026-12-02T10:00:00Z" },
  { ...MOCK_PROPOSAL_DEFAULTS, businessId: "business-rwt", approverIds: ["member-avery"], id: "proposal-12", ticketLabel: "RWT-1", proposedById: "member-morgan", title: "Yard sweep", description: "Sweep the yard every Friday before the weekend crew.", status: "pending", currentStep: 0, createdAt: "2026-12-03T08:00:00Z" },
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
  "proposal-7": [
    buildMockEvent("proposal-7", 1, "proposed", "member-sam", "", "2026-11-24T10:00:00Z"),
    buildMockEvent("proposal-7", 2, "declined", "member-morgan", "Covered by the daily standup.", "2026-11-25T09:00:00Z"),
  ],
  "proposal-8": [
    buildMockEvent("proposal-8", 1, "proposed", "member-quinn", "", "2026-11-25T11:00:00Z"),
    buildMockEvent("proposal-8", 2, "withdrawn", "member-quinn", "Found a better option.", "2026-11-26T08:00:00Z"),
  ],
  "proposal-9": [
    buildMockEvent("proposal-9", 1, "proposed", "member-rowan", "", "2026-11-27T09:00:00Z"),
    buildMockEvent("proposal-9", 2, "changes-requested", "member-morgan", "Who is the trainer?", "2026-11-27T12:00:00Z"),
    {
      ...buildMockEvent("proposal-9", 3, "edited", "member-rowan", "Added the trainer.", "2026-11-28T08:00:00Z"),
      version: 2,
      details: {
        changes: {
          description: {
            from: "Certify two more operators by the end of the month.",
            to: "Certify two more operators by the end of the month. Trainer: Dana from the supplier.",
          },
        },
      },
    },
  ],
  "proposal-10": [
    buildMockEvent("proposal-10", 1, "proposed", "member-sam", "", "2026-12-02T15:00:00Z"),
    {
      ...buildMockEvent("proposal-10", 2, "approved", "member-avery", "Morgan is away this week.", "2026-12-02T16:00:00Z"),
      details: { adminOverride: true, approverId: "member-morgan", nextApproverId: "member-jordan" },
    },
  ],
  "proposal-13": [
    buildMockEvent("proposal-13", 1, "proposed", "member-sam", "", "2026-12-04T09:00:00Z"),
    {
      ...buildMockEvent("proposal-13", 2, "approvers-changed", "member-avery", "Customer feedback sits with Riley's team, not Morgan's.", "2026-12-04T10:00:00Z"),
      details: { fromApproverIds: ["member-morgan", "member-avery"], toApproverIds: ["member-riley", "member-jordan"], backToChain: false },
    },
  ],
  "proposal-11": [buildMockEvent("proposal-11", 1, "proposed", "member-rowan", "", "2026-12-02T10:00:00Z")],
  "proposal-12": [buildMockEvent("proposal-12", 1, "proposed", "member-morgan", "", "2026-12-03T08:00:00Z")],
};
