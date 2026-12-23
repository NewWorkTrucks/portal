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

export const PROPOSAL_STATUS_CLASS_NAMES: Record<ProposalStatus, string> = {
  pending: "border-amber-500/40 bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
  "changes-requested": "border-primary/40 bg-primary/10 text-primary",
  approved: "border-emerald-500/50 text-emerald-700 dark:text-emerald-400",
  declined: "border-destructive/40 bg-destructive/10 text-destructive",
  withdrawn: "bg-muted text-muted-foreground",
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
