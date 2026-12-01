"use client";

import { useCallback, useEffect, useState } from "react";
import {
  approveProposal as approveProposalRequest,
  declineProposal as declineProposalRequest,
  editProposal as editProposalRequest,
  getProposalEvents,
  getProposals,
  proposeWork,
  requestProposalChanges as requestProposalChangesRequest,
  withdrawProposal as withdrawProposalRequest,
} from "@/api/proposals";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { getProposalApproverIds, getProposalFieldChanges, pickProposalFields } from "@/lib/proposals";
import { showRequestErrorToast } from "@/lib/toast";
import type {
  Proposal,
  ProposalApprovalFormValues,
  ProposalEvent,
  ProposalEventAction,
  ProposalEventDetails,
  ProposalFormValues,
  ProposalsState,
} from "@/types/proposal";

/**
 * Proposals for the current business (US-3.9). Live mode reads and writes through the database,
 * which enforces every rule. Mock mode applies the same rules in this browser tab only, and the
 * last approval doesn't add a card to the sample board.
 */
export function useProposals(): ProposalsState {
  const { dataMode } = useDataMode();
  const { currentUser, currentBusiness, teamMembers } = useCurrentUser();

  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [eventsByProposalId, setEventsByProposalId] = useState<Record<string, ProposalEvent[]>>({});
  const [isLoading, setIsLoading] = useState(dataMode === "live");

  const isLiveMode = dataMode === "live";
  const businessId = currentBusiness.id;

  useEffect(() => {
    if (!isLiveMode) {
      return;
    }
    let isCancelled = false;
    getProposals(businessId)
      .then((loadedProposals) => {
        if (!isCancelled) {
          setProposals(loadedProposals);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "load proposals");
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [isLiveMode, businessId]);

  function addMockEvent(proposal: Proposal, action: ProposalEventAction, note: string, details: ProposalEventDetails = {}) {
    setEventsByProposalId((previousEvents) => {
      const proposalEvents = previousEvents[proposal.id] ?? [];
      const mockEvent: ProposalEvent = {
        id: crypto.randomUUID(),
        proposalId: proposal.id,
        sequenceNumber: proposalEvents.length + 1,
        action,
        actorId: currentUser.id,
        note: note.trim(),
        version: proposal.version,
        details,
        occurredAt: new Date().toISOString(),
      };
      return { ...previousEvents, [proposal.id]: [...proposalEvents, mockEvent] };
    });
  }

  function replaceProposal(changedProposal: Proposal) {
    setProposals((previousProposals) =>
      previousProposals.map((proposal) => (proposal.id === changedProposal.id ? changedProposal : proposal)),
    );
  }

  /** Live mode: shows the saved proposal and reloads its history, so the log matches the database. */
  async function applySavedProposal(savedProposal: Proposal) {
    setProposals((previousProposals) =>
      previousProposals.some((proposal) => proposal.id === savedProposal.id)
        ? previousProposals.map((proposal) => (proposal.id === savedProposal.id ? savedProposal : proposal))
        : [savedProposal, ...previousProposals],
    );
    const savedEvents = await getProposalEvents(savedProposal.id);
    setEventsByProposalId((previousEvents) => ({ ...previousEvents, [savedProposal.id]: savedEvents }));
  }

  async function propose(formValues: ProposalFormValues) {
    const proposalFields = pickProposalFields(formValues);
    if (isLiveMode) {
      await applySavedProposal(await proposeWork(businessId, proposalFields, formValues.note.trim()));
      return;
    }
    const approverIds = getProposalApproverIds(teamMembers, businessId, currentUser.id);
    if (approverIds.length === 0) {
      throw new Error(
        "Nobody above you in this business can approve proposals. Department heads and admins can add the card to the board instead.",
      );
    }
    const mockProposal: Proposal = {
      ...proposalFields,
      id: crypto.randomUUID(),
      businessId,
      proposedById: currentUser.id,
      status: "pending",
      approverIds,
      currentStep: 0,
      version: 1,
      taskId: null,
      createdAt: new Date().toISOString(),
    };
    setProposals((previousProposals) => [mockProposal, ...previousProposals]);
    addMockEvent(mockProposal, "proposed", formValues.note);
  }

  async function editProposal(proposal: Proposal, formValues: ProposalFormValues) {
    const proposalFields = pickProposalFields(formValues);
    if (isLiveMode) {
      await applySavedProposal(await editProposalRequest(proposal.id, proposalFields, formValues.note.trim()));
      return;
    }
    const fieldChanges = getProposalFieldChanges(proposal, proposalFields);
    if (Object.keys(fieldChanges).length === 0) {
      throw new Error("Nothing changed.");
    }
    const approverIds = getProposalApproverIds(teamMembers, businessId, proposal.proposedById);
    const editedProposal: Proposal = {
      ...proposal,
      ...proposalFields,
      status: "pending",
      approverIds: approverIds.length > 0 ? approverIds : proposal.approverIds,
      currentStep: 0,
      version: proposal.version + 1,
    };
    replaceProposal(editedProposal);
    addMockEvent(editedProposal, "edited", formValues.note, { changes: fieldChanges });
  }

  async function approveProposal(proposal: Proposal, approval: ProposalApprovalFormValues) {
    if (isLiveMode) {
      await applySavedProposal(await approveProposalRequest(proposal.id, approval));
      return;
    }
    addMockEvent(proposal, "approved", approval.note);
    const isFinalApproval = proposal.currentStep === proposal.approverIds.length - 1;
    if (!isFinalApproval) {
      replaceProposal({ ...proposal, currentStep: proposal.currentStep + 1 });
      return;
    }
    // Sample data has no real card to link to, so taskId stays empty and "Open the card" is hidden.
    const approvedProposal: Proposal = { ...proposal, status: "approved" };
    replaceProposal(approvedProposal);
    addMockEvent(approvedProposal, "added-to-board", "", { ownerId: approval.ownerId || proposal.proposedById });
  }

  async function requestProposalChanges(proposal: Proposal, note: string) {
    if (isLiveMode) {
      await applySavedProposal(await requestProposalChangesRequest(proposal.id, note.trim()));
      return;
    }
    const changedProposal: Proposal = { ...proposal, status: "changes-requested" };
    replaceProposal(changedProposal);
    addMockEvent(changedProposal, "changes-requested", note);
  }

  async function declineProposal(proposal: Proposal, note: string) {
    if (isLiveMode) {
      await applySavedProposal(await declineProposalRequest(proposal.id, note.trim()));
      return;
    }
    const declinedProposal: Proposal = { ...proposal, status: "declined" };
    replaceProposal(declinedProposal);
    addMockEvent(declinedProposal, "declined", note);
  }

  async function withdrawProposal(proposal: Proposal, note: string) {
    if (isLiveMode) {
      await applySavedProposal(await withdrawProposalRequest(proposal.id, note.trim()));
      return;
    }
    const withdrawnProposal: Proposal = { ...proposal, status: "withdrawn" };
    replaceProposal(withdrawnProposal);
    addMockEvent(withdrawnProposal, "withdrawn", note);
  }

  const loadProposalEvents = useCallback(
    async (proposalId: string) => {
      if (!isLiveMode) {
        return;
      }
      try {
        const loadedEvents = await getProposalEvents(proposalId);
        setEventsByProposalId((previousEvents) => ({ ...previousEvents, [proposalId]: loadedEvents }));
      } catch (loadError) {
        showRequestErrorToast(loadError, "load this proposal's history");
      }
    },
    [isLiveMode],
  );

  return {
    proposals: proposals.filter((proposal) => proposal.businessId === businessId),
    eventsByProposalId,
    isLoading: isLiveMode && isLoading,
    loadProposalEvents,
    propose,
    editProposal,
    approveProposal,
    requestProposalChanges,
    declineProposal,
    withdrawProposal,
  };
}
