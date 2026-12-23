import type { ReactNode } from "react";
import type { KanbanEstimatedTurnaround, KanbanTaskPriority } from "@/types/kanban";
import type { TeamMember } from "@/types/team";

/** Open while "pending" or "changes-requested"; the other three are final (US-3.9). */
export type ProposalStatus = "pending" | "changes-requested" | "approved" | "declined" | "withdrawn";

export type ProposalEventAction =
  | "proposed"
  | "edited"
  | "changes-requested"
  | "approved"
  | "added-to-board"
  | "declined"
  | "withdrawn"
  | "approvers-changed";

/** The fields a proposal shares with the card it becomes. */
export type ProposalFields = {
  title: string;
  description: string;
  priority: KanbanTaskPriority;
  /** YYYY-MM-DD, or null for none. */
  dueDate: string | null;
  estimatedTurnaround: KanbanEstimatedTurnaround | null;
};

export type Proposal = ProposalFields & {
  id: string;
  /** Ticket number, such as VIM-14. Shared with the business's cards. */
  ticketLabel: string;
  businessId: string;
  proposedById: string;
  status: ProposalStatus;
  /** The proposer's managers, nearest first. The last one adds it to the board. */
  approverIds: string[];
  /** Who replaced the chain of command with their own list of approvers; null while the chain is used. */
  approversAssignedById: string | null;
  /** Index into approverIds of whose turn it is; everyone before it approved this version. */
  currentStep: number;
  /** Goes up with every change, which clears the approvals so far. */
  version: number;
  /** The card it became, once approved. */
  taskId: string | null;
  createdAt: string;
};

/** One entry in a proposal's audit log. Entries are never changed or removed. */
export type ProposalEvent = {
  id: string;
  proposalId: string;
  /** Orders the history; several steps can share a time. */
  sequenceNumber: number;
  action: ProposalEventAction;
  actorId: string | null;
  note: string;
  /** The proposal's version when this happened. */
  version: number;
  /** For edits, each changed field's before and after. For the board, the new card's id. */
  details: ProposalEventDetails;
  occurredAt: string;
};

export type ProposalFieldChange = { from: unknown; to: unknown };

export type ProposalEventDetails = {
  changes?: Partial<Record<keyof ProposalFields, ProposalFieldChange>>;
  taskId?: string;
  ownerId?: string;
  /** For the board, when added early: the managers who didn't get to approve. */
  skippedApproverIds?: string[];
  /** An admin approved on someone else's turn, for this manager. */
  adminOverride?: boolean;
  approverId?: string;
  /** An admin's approval: the manager it went to next. */
  nextApproverId?: string;
  /** When the approvers were changed: the list before and after, and whether it went back to the chain. */
  fromApproverIds?: string[];
  toApproverIds?: string[];
  backToChain?: boolean;
};

/** What the signed-in person may do with a proposal right now. */
export type ProposalPermissions = {
  canEdit: boolean;
  canApprove: boolean;
  /** True when this approval is the last one, so it adds the card. */
  isFinalApproval: boolean;
  /** A department head or admin may add the card now, without waiting for the managers above. */
  canAddEarly: boolean;
  /** An admin approves on someone else's turn and picks who it goes to next. */
  isAdminOverride: boolean;
  canRequestChanges: boolean;
  canDecline: boolean;
  canWithdraw: boolean;
  /** Admins and people with the Proposals permission choose who approves an open proposal. */
  canChangeApprovers: boolean;
};

export type ProposalFormValues = ProposalFields & {
  /** Why it's needed (new proposals) or what changed and why (edits). */
  note: string;
};

export type ProposalFormProps = {
  initialValues: ProposalFormValues;
  /** "propose" for a new proposal; "edit" for a change, where a manager must say why. */
  mode: "propose" | "edit";
  isNoteRequired: boolean;
  submitLabel: string;
  onSubmit: (formValues: ProposalFormValues) => Promise<void>;
  onCancel: () => void;
};

export type ProposalNoteFormProps = {
  noteLabel: string;
  notePlaceholder: string;
  isNoteRequired: boolean;
  submitLabel: string;
  isDestructive?: boolean;
  onSubmit: (note: string) => Promise<void>;
  onCancel: () => void;
};

export type ProposalApprovalFormValues = {
  /** Optional for an approval; the required reason when adding early. */
  note: string;
  /** Final approval or adding early: who owns the new card. */
  ownerId: string;
  /** Add to the board now, skipping the managers above. */
  isAddedEarly: boolean;
  /** An admin approving on someone else's turn. */
  isAdminOverride: boolean;
  /** An admin's override: the manager it goes to next. Empty when it adds the card. */
  nextApproverId: string;
};

export type ProposalApprovalFormProps = {
  isFinalApproval: boolean;
  /** Offers "Add to the board now" instead of sending it up. */
  canAddEarly: boolean;
  /** Who it goes to next, when this isn't the final approval. */
  nextApproverName: string;
  /** The managers who'd be skipped by adding it now. */
  skippedApproverNames: string[];
  initialValues: ProposalApprovalFormValues;
  /** When adding the card: the people the approver may assign it to. */
  ownerOptions: TeamMember[];
  /** True when the approver may pick anyone in the business, not only their own team. */
  isOwnerAnyone: boolean;
  /** Set when an admin approves on someone else's turn: the managers after this step, in order. */
  overrideNextApprovers: TeamMember[] | null;
  onSubmit: (formValues: ProposalApprovalFormValues) => Promise<void>;
  onCancel: () => void;
};

export type ProposalApproversFormValues = {
  /** The approvers in the order they approve. The last one adds the card. */
  approverIds: string[];
  /** Why the approvers are being changed. Required. */
  note: string;
  /** Replaces the list with the proposer's chain of command. */
  isBackToChain: boolean;
};

export type ProposalApproversFormProps = {
  initialApproverIds: string[];
  /** People the proposal can go to: everyone in the business except the proposer. */
  candidates: TeamMember[];
  /** People on the current person's own team, so the others can be marked as outside it. */
  ownTeamIds: string[];
  /** Shown when the list was chosen by someone, so it can go back to the chain. */
  canGoBackToChain: boolean;
  onSubmit: (formValues: ProposalApproversFormValues) => Promise<void>;
  onCancel: () => void;
};

/** The dialog open on the proposals page, if any. */
export type ProposalDialog =
  | { kind: "propose" }
  | { kind: "edit"; proposal: Proposal }
  | { kind: "approve"; proposal: Proposal }
  | { kind: "request-changes"; proposal: Proposal }
  | { kind: "decline"; proposal: Proposal }
  | { kind: "withdraw"; proposal: Proposal }
  | { kind: "change-approvers"; proposal: Proposal };

export type ProposalsState = {
  proposals: Proposal[];
  /** The ones it's the current person's turn to approve. */
  waitingForYou: Proposal[];
  eventsByProposalId: Record<string, ProposalEvent[]>;
  isLoading: boolean;
  /** Loads the list again and returns it, or null if it couldn't load. */
  reloadProposals: () => Promise<Proposal[] | null>;
  /** Loads a proposal's latest history. */
  loadProposalEvents: (proposalId: string) => Promise<void>;
  propose: (formValues: ProposalFormValues) => Promise<void>;
  editProposal: (proposal: Proposal, formValues: ProposalFormValues) => Promise<void>;
  approveProposal: (proposal: Proposal, formValues: ProposalApprovalFormValues) => Promise<void>;
  requestProposalChanges: (proposal: Proposal, note: string) => Promise<void>;
  declineProposal: (proposal: Proposal, note: string) => Promise<void>;
  withdrawProposal: (proposal: Proposal, note: string) => Promise<void>;
  changeProposalApprovers: (proposal: Proposal, formValues: ProposalApproversFormValues) => Promise<void>;
};

export type ProposalOpenFromUrlProps = {
  proposals: Proposal[];
  isLoading: boolean;
  onReloadProposals: ProposalsState["reloadProposals"];
  onOpenProposal: (proposalId: string) => void;
};

export type ProposalDetailsProps = {
  proposal: Proposal;
  events: ProposalEvent[] | undefined;
  teamMembers: TeamMember[];
  permissions: ProposalPermissions;
  onOpenDialog: (dialog: ProposalDialog) => void;
};

export type ProposalHistoryProps = {
  events: ProposalEvent[] | undefined;
  teamMembers: TeamMember[];
};

export type ProposalSectionProps = {
  title: string;
  description?: string;
  proposals: Proposal[];
  isDefaultOpen: boolean;
  /** Keeps the section open while it holds a search or filter match, or the selected proposal. */
  isForcedOpen: boolean;
  selectedProposalId: string | null;
  getPersonName: (personId: string) => string;
  onSelectProposal: (proposalId: string) => void;
  /** Buttons beside a row, outside the button that opens it. */
  renderRowActions?: (proposal: Proposal) => ReactNode;
  /** Sits under the header, such as a filter for this section only. */
  children?: ReactNode;
  tourTarget?: string;
};

export type ProposalStatusFilterProps = {
  statusFilters: ProposalStatus[];
  onChangeStatusFilters: (statusFilters: ProposalStatus[]) => void;
};

export type AdminProposalListProps = {
  /** Proposals outside the admin's own chain that match the search and status, for the proposer options. */
  proposals: Proposal[];
  /** The ones left after the search, status and proposer filters. */
  visibleProposals: Proposal[];
  teamMembers: TeamMember[];
  proposerFilters: string[];
  onChangeProposerFilters: (proposerIds: string[]) => void;
  isForcedOpen: boolean;
  selectedProposalId: string | null;
  getPersonName: (personId: string) => string;
  onSelectProposal: (proposalId: string) => void;
};
