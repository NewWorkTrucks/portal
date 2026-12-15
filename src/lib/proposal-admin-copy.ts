import { getCurrentApproverId } from "@/lib/proposals";
import type { Proposal, ProposalDialog } from "@/types/proposal";

type ProposalActionKind = Exclude<ProposalDialog["kind"], "propose" | "change-approvers">;

export type ProposalAdminCopy = {
  title: string;
  description: string;
  submitLabel: string;
};

/**
 * Whether an admin is acting on a step or proposal that belongs to someone else. Decline, approve and
 * ask for changes belong to the current approver; withdraw and edit belong to the proposer.
 */
export function isAdminActingForAnother(
  actionKind: ProposalActionKind,
  proposal: Proposal,
  actorId: string,
  canManageAllProposals: boolean,
): boolean {
  if (!canManageAllProposals) {
    return false;
  }
  const isProposerAction = actionKind === "withdraw" || actionKind === "edit";
  return isProposerAction ? proposal.proposedById !== actorId : getCurrentApproverId(proposal) !== actorId;
}

/** Sample wording for admin actions on someone else's proposal. Null when the action is the actor's own. */
export function getProposalAdminCopy(
  actionKind: ProposalActionKind,
  proposal: Proposal,
  actorId: string,
  canManageAllProposals: boolean,
  getPersonName: (personId: string) => string,
): ProposalAdminCopy | null {
  if (!isAdminActingForAnother(actionKind, proposal, actorId, canManageAllProposals)) {
    return null;
  }
  const approverName = getPersonName(getCurrentApproverId(proposal) ?? proposal.approverIds[proposal.currentStep]);
  const proposerName = getPersonName(proposal.proposedById);

  switch (actionKind) {
    case "decline":
      return {
        title: `Decline "${proposal.title}" for ${approverName}?`,
        description: `You're acting as an admin, so ${approverName}'s step is skipped. ${proposerName} is told with your note. The proposal is closed for good, and its history stays.`,
        submitLabel: "Decline proposal",
      };
    case "withdraw":
      return {
        title: `Withdraw "${proposal.title}" for ${proposerName}?`,
        description: `This closes it for good. ${proposerName} is told, and its history stays.`,
        submitLabel: "Withdraw proposal",
      };
    case "approve":
      return {
        title: `Approve "${proposal.title}" for ${approverName}?`,
        description: `${approverName} hasn't approved this step yet. Your approval is recorded as an admin override. Next, you choose where it goes.`,
        submitLabel: "Approve and choose next step",
      };
    case "request-changes":
      return {
        title: `Ask ${proposerName} for changes?`,
        description: `Your note goes to ${proposerName}, who can update the proposal. The history keeps the approval it replaces.`,
        submitLabel: "Ask for changes",
      };
    case "edit":
      return {
        title: `Edit "${proposal.title}" for ${proposerName}?`,
        description: `Any change clears the approvals so far and starts again from the first approver. Your name is shown in the history.`,
        submitLabel: "Save changes",
      };
  }
}
