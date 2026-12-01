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
  | "withdrawn";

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
  businessId: string;
  proposedById: string;
  status: ProposalStatus;
  /** The proposer's managers, nearest first. The last one adds it to the board. */
  approverIds: string[];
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
};

/** What the signed-in person may do with a proposal right now. */
export type ProposalPermissions = {
  canEdit: boolean;
  canApprove: boolean;
  /** True when this approval is the last one, so it adds the card. */
  isFinalApproval: boolean;
  canRequestChanges: boolean;
  canDecline: boolean;
  canWithdraw: boolean;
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
  note: string;
  /** Final approval only: who owns the new card. */
  ownerId: string;
};

export type ProposalApprovalFormProps = {
  isFinalApproval: boolean;
  initialValues: ProposalApprovalFormValues;
  /** Final approval only: the people the approver may assign the card to. */
  ownerOptions: TeamMember[];
  onSubmit: (formValues: ProposalApprovalFormValues) => Promise<void>;
  onCancel: () => void;
};

/** The dialog open on the proposals page, if any. */
export type ProposalDialog =
  | { kind: "propose" }
  | { kind: "edit"; proposal: Proposal }
  | { kind: "approve"; proposal: Proposal }
  | { kind: "request-changes"; proposal: Proposal }
  | { kind: "decline"; proposal: Proposal }
  | { kind: "withdraw"; proposal: Proposal };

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
