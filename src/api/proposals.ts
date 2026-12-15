import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { KanbanProposalEventRow, KanbanProposalRow } from "@/types/live/rows";
import type {
  Proposal,
  ProposalApprovalFormValues,
  ProposalApproversFormValues,
  ProposalEvent,
  ProposalFields,
} from "@/types/proposal";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

function toProposal(proposalRow: KanbanProposalRow): Proposal {
  return {
    id: proposalRow.id,
    businessId: proposalRow.business_id,
    proposedById: proposalRow.proposed_by,
    title: proposalRow.title,
    description: proposalRow.description,
    priority: proposalRow.priority,
    dueDate: proposalRow.due_date,
    estimatedTurnaround:
      proposalRow.estimated_turnaround_amount !== null && proposalRow.estimated_turnaround_unit
        ? { amount: Number(proposalRow.estimated_turnaround_amount), unit: proposalRow.estimated_turnaround_unit }
        : null,
    status: proposalRow.status,
    approverIds: proposalRow.approver_ids,
    approversAssignedById: proposalRow.approvers_assigned_by,
    currentStep: proposalRow.current_step,
    version: proposalRow.version,
    taskId: proposalRow.task_id,
    ticketLabel: proposalRow.ticket_label,
    createdAt: proposalRow.created_at,
  };
}

function toProposalFieldParameters(fields: ProposalFields) {
  return {
    p_title: fields.title,
    p_description: fields.description,
    p_priority: fields.priority,
    p_due_date: fields.dueDate,
    p_turnaround_amount: fields.estimatedTurnaround?.amount ?? null,
    p_turnaround_unit: fields.estimatedTurnaround?.unit ?? null,
  };
}

async function callProposalFunction(functionName: string, parameters: Record<string, unknown>): Promise<Proposal> {
  const { data, error } = await getSupabase().rpc(functionName, parameters);
  if (error) {
    throw error;
  }
  return toProposal(data as KanbanProposalRow);
}

/** Proposals in a business the signed-in person proposed or must approve, newest first (US-3.9). */
export async function getProposals(businessId: string): Promise<Proposal[]> {
  const { data, error } = await getSupabase()
    .from("kanban_proposals")
    .select("*")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });
  if (error) {
    throw error;
  }
  return (data as KanbanProposalRow[]).map(toProposal);
}

/** A proposal's audit log, oldest first. */
export async function getProposalEvents(proposalId: string): Promise<ProposalEvent[]> {
  const { data, error } = await getSupabase()
    .from("kanban_proposal_events")
    .select("*")
    .eq("proposal_id", proposalId)
    .order("sequence_number", { ascending: true });
  if (error) {
    throw error;
  }
  return (data as KanbanProposalEventRow[]).map((eventRow) => ({
    id: eventRow.id,
    proposalId: eventRow.proposal_id,
    sequenceNumber: eventRow.sequence_number,
    action: eventRow.action,
    actorId: eventRow.actor_id,
    note: eventRow.note,
    version: eventRow.version,
    details: eventRow.details,
    occurredAt: eventRow.occurred_at,
  }));
}

export function proposeWork(businessId: string, fields: ProposalFields, note: string): Promise<Proposal> {
  return callProposalFunction("kanban_propose", {
    p_business_id: businessId,
    ...toProposalFieldParameters(fields),
    p_note: note,
  });
}

export function editProposal(proposalId: string, fields: ProposalFields, note: string): Promise<Proposal> {
  return callProposalFunction("kanban_edit_proposal", {
    p_proposal_id: proposalId,
    ...toProposalFieldParameters(fields),
    p_note: note,
  });
}

/** On the last approval, the database adds the card in Not Started for ownerId. */
export function approveProposal(proposalId: string, approval: ProposalApprovalFormValues): Promise<Proposal> {
  return callProposalFunction("kanban_approve_proposal", {
    p_proposal_id: proposalId,
    p_note: approval.note,
    p_owner_id: approval.ownerId || null,
  });
}

/** A department head or admin, on their turn, adds the card without waiting for the managers above. */
export function approveAndAddProposal(proposalId: string, approval: ProposalApprovalFormValues): Promise<Proposal> {
  return callProposalFunction("kanban_approve_and_add_proposal", {
    p_proposal_id: proposalId,
    p_reason: approval.note,
    p_owner_id: approval.ownerId || null,
  });
}

/** An admin approves on someone else's turn and picks who it goes to next. On the last step it adds the card. */
export function adminApproveProposal(proposalId: string, approval: ProposalApprovalFormValues): Promise<Proposal> {
  return callProposalFunction("kanban_admin_approve_proposal", {
    p_proposal_id: proposalId,
    p_note: approval.note,
    p_next_approver_id: approval.nextApproverId || null,
    p_owner_id: approval.ownerId || null,
  });
}

export function requestProposalChanges(proposalId: string, note: string): Promise<Proposal> {
  return callProposalFunction("kanban_request_proposal_changes", { p_proposal_id: proposalId, p_note: note });
}

export function declineProposal(proposalId: string, note: string): Promise<Proposal> {
  return callProposalFunction("kanban_decline_proposal", { p_proposal_id: proposalId, p_note: note });
}

export function withdrawProposal(proposalId: string, note: string): Promise<Proposal> {
  return callProposalFunction("kanban_withdraw_proposal", { p_proposal_id: proposalId, p_note: note });
}

/** An admin (or anyone with the Proposals permission) chooses who approves, or goes back to the chain of command. */
export function assignProposalApprovers(proposalId: string, formValues: ProposalApproversFormValues): Promise<Proposal> {
  return callProposalFunction("kanban_assign_proposal_approvers", {
    p_proposal_id: proposalId,
    p_approver_ids: formValues.isBackToChain ? null : formValues.approverIds,
    p_note: formValues.note,
  });
}
