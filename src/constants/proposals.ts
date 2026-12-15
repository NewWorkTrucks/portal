import type { ProposalEventAction, ProposalFields, ProposalStatus } from "@/types/proposal";

/** The URL parameter that opens one proposal. */
export const PROPOSAL_PARAM = "proposal";

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  pending: "Waiting for approval",
  "changes-requested": "Changes asked for",
  approved: "Added to the board",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

export const PROPOSAL_EVENT_LABELS: Record<ProposalEventAction, string> = {
  proposed: "proposed it",
  edited: "edited it",
  "changes-requested": "asked for changes",
  approved: "approved",
  "added-to-board": "added it to the board",
  declined: "declined it",
  withdrawn: "withdrew it",
  "approvers-changed": "changed who approves it",
};

export const PROPOSAL_FIELD_LABELS: Record<keyof ProposalFields, string> = {
  title: "Title",
  description: "Description",
  priority: "Priority",
  dueDate: "Due date",
  estimatedTurnaround: "Estimated turnaround",
};

export const OPEN_PROPOSAL_STATUSES: ProposalStatus[] = ["pending", "changes-requested"];
