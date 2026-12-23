import { OPEN_PROPOSAL_STATUSES } from "@/constants/proposals";
import type {
  Proposal,
  ProposalEventDetails,
  ProposalFields,
  ProposalPermissions,
  ProposalStatus,
} from "@/types/proposal";
import type { PortalRole } from "@/types/roles";
import type { TeamMember } from "@/types/team";

// Same guard as the database, in case a reporting chain is ever bad data.
const MAX_CHAIN_LENGTH = 50;

/**
 * The person's managers who belong to the business, nearest first, up to the top (US-3.9). Mirrors
 * kanban_private.proposal_approvers; mock mode uses it, live mode gets the list from the database.
 */
export function getProposalApproverIds(teamMembers: TeamMember[], businessId: string, proposerId: string): string[] {
  const approverIds: string[] = [];
  let managerId = teamMembers.find((teamMember) => teamMember.id === proposerId)?.reportsToId;

  while (managerId && approverIds.length < MAX_CHAIN_LENGTH && !approverIds.includes(managerId)) {
    const manager = teamMembers.find((teamMember) => teamMember.id === managerId);
    if (!manager) {
      break;
    }
    if (manager.businessIds.includes(businessId)) {
      approverIds.push(manager.id);
    }
    managerId = manager.reportsToId;
  }

  return approverIds;
}

/** The proposer and their approvers are in a proposal's chain. */
export function isInProposalChain(proposal: Proposal, personId: string): boolean {
  return proposal.proposedById === personId || proposal.approverIds.includes(personId);
}

/** The proposer and their approvers see a proposal. Mock mode uses this; in live mode the database decides. */
export function canSeeProposal(proposal: Proposal, personId: string): boolean {
  return isInProposalChain(proposal, personId);
}

/** Admins also see every proposal in their business (decided 2026-12-03). What they may do is in getProposalPermissions. */
export function canViewProposal(proposal: Proposal, personId: string, canManageAllProposals: boolean): boolean {
  return canSeeProposal(proposal, personId) || canManageAllProposals;
}

/** The managers who'd be skipped if the current approver added the proposal now. */
export function getSkippedApproverIds(proposal: Proposal): string[] {
  return proposal.approverIds.slice(proposal.currentStep + 1);
}

export function isProposalOpen(proposal: Proposal): boolean {
  return OPEN_PROPOSAL_STATUSES.includes(proposal.status);
}

/** The manager whose turn it is, while the proposal waits for approval. */
export function getCurrentApproverId(proposal: Proposal): string | null {
  return proposal.status === "pending" ? proposal.approverIds[proposal.currentStep] ?? null : null;
}

/** Matches the ticket label (NWT-12, any capitals) or the title. An empty search matches everything. */
export function isProposalMatchingSearch(proposal: Proposal, searchText: string): boolean {
  const normalizedSearchText = searchText.trim().toLowerCase();
  if (!normalizedSearchText) {
    return true;
  }
  return (
    proposal.ticketLabel.toLowerCase().includes(normalizedSearchText) ||
    proposal.title.toLowerCase().includes(normalizedSearchText)
  );
}

/** Matches the search and, when any statuses are picked, one of them. */
export function isProposalMatchingFilters(proposal: Proposal, searchText: string, statusFilters: ProposalStatus[]): boolean {
  return (
    isProposalMatchingSearch(proposal, searchText) &&
    (statusFilters.length === 0 || statusFilters.includes(proposal.status))
  );
}

/** Who has to act next: the proposer while changes are asked for, otherwise the manager whose turn it is. */
export function getNextActionPersonId(proposal: Proposal): string | null {
  if (!isProposalOpen(proposal)) {
    return null;
  }
  return proposal.status === "changes-requested" ? proposal.proposedById : getCurrentApproverId(proposal);
}

/** Mirrors the database rules, so only allowed actions are shown. The database still decides. */
export function getProposalPermissions(
  proposal: Proposal,
  currentUserId: string,
  currentUserRole: PortalRole,
  canManageAllProposals: boolean,
): ProposalPermissions {
  const isOpen = isProposalOpen(proposal);
  const isProposer = proposal.proposedById === currentUserId;
  const isApprover = proposal.approverIds.includes(currentUserId);
  const isAdmin = canManageAllProposals;
  const currentApproverId = getCurrentApproverId(proposal);
  const isMyTurn = currentApproverId === currentUserId;
  // Admins can approve on someone else's turn, picking who it goes to next.
  const isAdminOverride = isAdmin && currentApproverId !== null && !isMyTurn;

  return {
    canEdit: isOpen && (isProposer || isApprover || isAdmin),
    canApprove: isMyTurn || isAdminOverride,
    isFinalApproval: (isMyTurn || isAdminOverride) && proposal.currentStep === proposal.approverIds.length - 1,
    canAddEarly: isMyTurn && proposal.currentStep < proposal.approverIds.length - 1 && currentUserRole !== "member",
    isAdminOverride,
    canRequestChanges: isOpen && (isApprover || isAdmin) && proposal.status === "pending",
    canDecline: isOpen && (isApprover || isAdmin),
    canWithdraw: isOpen && (isProposer || isAdmin),
    canChangeApprovers: isOpen && isAdmin,
  };
}

function areFieldValuesEqual(firstValue: unknown, secondValue: unknown): boolean {
  return JSON.stringify(firstValue ?? null) === JSON.stringify(secondValue ?? null);
}

/** Each field that differs, with its before and after, as the database logs it. */
export function getProposalFieldChanges(
  proposal: ProposalFields,
  nextFields: ProposalFields,
): NonNullable<ProposalEventDetails["changes"]> {
  const fieldNames: (keyof ProposalFields)[] = ["title", "description", "priority", "dueDate", "estimatedTurnaround"];
  const changes: NonNullable<ProposalEventDetails["changes"]> = {};

  for (const fieldName of fieldNames) {
    if (!areFieldValuesEqual(proposal[fieldName], nextFields[fieldName])) {
      changes[fieldName] = { from: proposal[fieldName] ?? null, to: nextFields[fieldName] ?? null };
    }
  }

  return changes;
}

export function pickProposalFields(fields: ProposalFields): ProposalFields {
  return {
    title: fields.title.trim(),
    description: fields.description.trim(),
    priority: fields.priority,
    dueDate: fields.dueDate || null,
    estimatedTurnaround: fields.estimatedTurnaround,
  };
}
