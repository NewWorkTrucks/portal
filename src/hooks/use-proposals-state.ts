"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminApproveProposal,
  assignProposalApprovers,
  approveAndAddProposal,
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
import { usePortalFeatures } from "@/components/portal-features-provider";
import { addMockAccessLogEntry } from "@/data/mock-access-log";
import { MOCK_PROPOSAL_EVENTS, MOCK_PROPOSALS } from "@/data/mock-proposals";
import {
  canViewProposal,
  getCurrentApproverId,
  getProposalApproverIds,
  getProposalFieldChanges,
  getSkippedApproverIds,
  pickProposalFields,
} from "@/lib/proposals";
import { createRejoinHandler } from "@/lib/realtime";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { showRequestErrorToast } from "@/lib/toast";
import type {
  Proposal,
  ProposalApprovalFormValues,
  ProposalApproversFormValues,
  ProposalEvent,
  ProposalEventAction,
  ProposalEventDetails,
  ProposalFormValues,
  ProposalsState,
} from "@/types/proposal";

/**
 * Proposals for the current business (US-3.9), used through ProposalsProvider. Live mode reads and
 * writes through the database, which enforces every rule. While proposals are on, it loads again when
 * one changes, or when the person comes back to this tab. Mock mode applies the same rules in this
 * browser tab only, and the last approval doesn't add a card to the sample board.
 */
export function useProposalsState(): ProposalsState {
  const { dataMode } = useDataMode();
  const { currentUser, currentBusiness, teamMembers, hasPermission } = useCurrentUser();
  const canManageAllProposals = hasPermission("proposals");
  const { status: featuresStatus, isFeatureAvailable } = usePortalFeatures();

  const isLiveMode = dataMode === "live";
  const businessId = currentBusiness.id;
  const isLoadingOn = isLiveMode && featuresStatus === "ready" && isFeatureAvailable("proposals");
  // Ignores a slower, older load that finishes after a newer one.
  const latestLoadNumberRef = useRef(0);

  const [allProposals, setProposals] = useState<Proposal[]>(isLiveMode ? [] : MOCK_PROPOSALS);
  const [eventsByProposalId, setEventsByProposalId] = useState<Record<string, ProposalEvent[]>>(
    isLiveMode ? {} : MOCK_PROPOSAL_EVENTS,
  );
  // Which business the list was last loaded for, even if that load failed.
  const [loadedBusinessId, setLoadedBusinessId] = useState<string | null>(null);

  const proposals = useMemo(
    () =>
      allProposals.filter(
        (proposal) =>
          proposal.businessId === businessId &&
          (isLiveMode || canViewProposal(proposal, currentUser.id, canManageAllProposals)),
      ),
    [allProposals, businessId, isLiveMode, currentUser.id, canManageAllProposals],
  );
  const waitingForYou = useMemo(
    () => proposals.filter((proposal) => getCurrentApproverId(proposal) === currentUser.id),
    [proposals, currentUser.id],
  );

  function addMockEvent(proposal: Proposal, action: ProposalEventAction, note: string, details: ProposalEventDetails = {}) {
    const isAddedEarly = action === "added-to-board" && details.skippedApproverIds !== undefined;
    addMockAccessLogEntry(currentUser, "proposal-write", `proposals/${isAddedEarly ? "added-early" : action}`, {
      proposal_id: proposal.id,
      ...(isAddedEarly && { reason: note.trim(), skipped_approver_ids: details.skippedApproverIds }),
    });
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
      // Sample numbers continue after the sample proposals; live numbers come from the database.
      ticketLabel: `NWT-${41 + allProposals.length}`,
      businessId,
      proposedById: currentUser.id,
      status: "pending",
      approverIds,
      approversAssignedById: null,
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
      // A list an admin chose stays; only a proposal still on the chain of command recalculates it.
      approverIds:
        proposal.approversAssignedById === null && approverIds.length > 0 ? approverIds : proposal.approverIds,
      currentStep: 0,
      version: proposal.version + 1,
    };
    replaceProposal(editedProposal);
    addMockEvent(editedProposal, "edited", formValues.note, { changes: fieldChanges });
  }

  async function approveProposal(proposal: Proposal, approval: ProposalApprovalFormValues) {
    if (isLiveMode) {
      const approveRequest = approval.isAddedEarly
        ? approveAndAddProposal
        : approval.isAdminOverride
          ? adminApproveProposal
          : approveProposalRequest;
      await applySavedProposal(await approveRequest(proposal.id, approval));
      return;
    }
    if (approval.isAdminOverride && proposal.currentStep < proposal.approverIds.length - 1) {
      const nextStep = proposal.approverIds.indexOf(approval.nextApproverId);
      addMockEvent(proposal, "approved", approval.note, {
        adminOverride: true,
        approverId: proposal.approverIds[proposal.currentStep],
        nextApproverId: approval.nextApproverId,
        skippedApproverIds: proposal.approverIds.slice(proposal.currentStep + 1, nextStep),
      });
      replaceProposal({ ...proposal, currentStep: nextStep });
      return;
    }
    if (approval.isAddedEarly) {
      const addedProposal: Proposal = { ...proposal, status: "approved" };
      replaceProposal(addedProposal);
      addMockEvent(addedProposal, "approved", "");
      addMockEvent(addedProposal, "added-to-board", approval.note, {
        ownerId: approval.ownerId || proposal.proposedById,
        skippedApproverIds: getSkippedApproverIds(proposal),
      });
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

  async function changeProposalApprovers(proposal: Proposal, formValues: ProposalApproversFormValues) {
    if (isLiveMode) {
      await applySavedProposal(await assignProposalApprovers(proposal.id, formValues));
      return;
    }
    const chainApproverIds = getProposalApproverIds(teamMembers, businessId, proposal.proposedById);
    const nextApproverIds = formValues.isBackToChain ? chainApproverIds : formValues.approverIds;
    if (nextApproverIds.length === 0) {
      throw new Error("No manager above the proposer works in this business, so there is no chain to go back to.");
    }
    const changedProposal: Proposal = {
      ...proposal,
      approverIds: nextApproverIds,
      approversAssignedById: formValues.isBackToChain ? null : currentUser.id,
      currentStep: 0,
    };
    replaceProposal(changedProposal);
    addMockEvent(changedProposal, "approvers-changed", formValues.note, {
      fromApproverIds: proposal.approverIds,
      toApproverIds: nextApproverIds,
      backToChain: formValues.isBackToChain,
    });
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

  const loadProposals = useCallback(async (): Promise<Proposal[] | null> => {
    latestLoadNumberRef.current += 1;
    const loadNumber = latestLoadNumberRef.current;
    try {
      const loadedProposals = await getProposals(businessId);
      if (loadNumber === latestLoadNumberRef.current) {
        setProposals(loadedProposals);
        setLoadedBusinessId(businessId);
      }
      return loadedProposals;
    } catch (loadError) {
      if (loadNumber === latestLoadNumberRef.current) {
        setLoadedBusinessId(businessId);
        showRequestErrorToast(loadError, "load proposals");
      }
      return null;
    }
  }, [businessId]);

  const reloadProposals = useCallback(async () => {
    if (!isLiveMode) {
      return proposals;
    }
    return loadProposals();
  }, [isLiveMode, proposals, loadProposals]);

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

  useEffect(() => {
    const supabase = isLoadingOn ? getSupabaseBrowserClient() : null;
    if (!supabase) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading external data on mount
    void loadProposals();

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void loadProposals();
      }
    }

    // RLS limits Realtime to proposals this person can see. Their own saves also arrive here.
    const realtimeChannel = supabase
      .channel(`kanban-proposals-${businessId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "kanban_proposals", filter: `business_id=eq.${businessId}` },
        () => void loadProposals(),
      )
      .subscribe(createRejoinHandler(() => void loadProposals()));
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(realtimeChannel);
    };
  }, [isLoadingOn, businessId, loadProposals]);

  return {
    proposals,
    waitingForYou,
    eventsByProposalId,
    isLoading: isLoadingOn && loadedBusinessId !== businessId,
    reloadProposals,
    loadProposalEvents,
    propose,
    editProposal,
    approveProposal,
    requestProposalChanges,
    declineProposal,
    withdrawProposal,
    changeProposalApprovers,
  };
}
