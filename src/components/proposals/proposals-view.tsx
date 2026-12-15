"use client";

import { Lightbulb, Plus, Search } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import ProposalApprovalForm from "@/components/forms/proposal-approval-form";
import ProposalApproversForm from "@/components/forms/proposal-approvers-form";
import ProposalForm from "@/components/forms/proposal-form";
import ProposalNoteForm from "@/components/forms/proposal-note-form";
import KanbanCardTemplateMenu from "@/components/kanban/kanban-card-template-menu";
import AdminProposalList from "@/components/proposals/admin-proposal-list";
import PageTour from "@/components/tour/page-tour";
import PageTourButton from "@/components/tour/page-tour-button";
import ProposalDetails from "@/components/proposals/proposal-details";
import ProposalListItemText from "@/components/proposals/proposal-list-item-text";
import ProposalOpenFromUrl from "@/components/proposals/proposal-open-from-url";
import { useProposals } from "@/components/proposals/proposals-provider";
import { useRecordOpened } from "@/hooks/use-record-activity";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  getCurrentApproverId,
  getProposalApproverIds,
  getProposalPermissions,
  getSkippedApproverIds,
  isInProposalChain,
  isProposalMatchingSearch,
  isProposalOpen,
} from "@/lib/proposals";
import { getProposalAdminCopy } from "@/lib/proposal-admin-copy";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { CardTemplate } from "@/types/card-template";
import type { TeamMember } from "@/types/team";
import type {
  Proposal,
  ProposalApprovalFormValues,
  ProposalApproversFormValues,
  ProposalDialog,
  ProposalFormValues,
} from "@/types/proposal";

const EMPTY_PROPOSAL_FORM_VALUES: ProposalFormValues = {
  title: "",
  description: "",
  priority: "medium",
  dueDate: null,
  estimatedTurnaround: null,
  note: "",
};

const DIALOG_TITLES: Record<ProposalDialog["kind"], string> = {
  propose: "Propose work",
  edit: "Edit proposal",
  approve: "Approve proposal",
  "request-changes": "Ask for changes",
  decline: "Decline proposal",
  withdraw: "Withdraw proposal",
  "change-approvers": "Change approvers",
};

/**
 * Proposals (US-3.9): propose work, and approve, change or decline what your team proposes. A
 * proposal goes up the reporting chain and becomes a card when the person at the top approves it.
 */
export default function ProposalsView() {
  const {
    proposals,
    waitingForYou,
    eventsByProposalId,
    isLoading,
    reloadProposals,
    loadProposalEvents,
    propose,
    editProposal,
    approveProposal,
    requestProposalChanges,
    declineProposal,
    withdrawProposal,
    changeProposalApprovers,
  } = useProposals();
  const { currentUser, currentBusiness, teamMembers, hasPermission } = useCurrentUser();

  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [openDialog, setOpenDialog] = useState<ProposalDialog | null>(null);
  // A template fills the propose form by remounting it with new starting values.
  const [proposalFormInitialValues, setProposalFormInitialValues] = useState<ProposalFormValues>(EMPTY_PROPOSAL_FORM_VALUES);
  const [proposalFormKey, setProposalFormKey] = useState(0);

  const yourProposals = useMemo(
    () => proposals.filter((proposal) => proposal.proposedById === currentUser.id),
    [proposals, currentUser.id],
  );
  const yourTeamsProposals = useMemo(
    () =>
      proposals.filter(
        (proposal) =>
          proposal.approverIds.includes(currentUser.id) &&
          proposal.proposedById !== currentUser.id &&
          getCurrentApproverId(proposal) !== currentUser.id,
      ),
    [proposals, currentUser.id],
  );
  // Admins see proposals outside their chain too, read-only (decided 2026-12-03).
  const canManageAllProposals = hasPermission("proposals");
  const adminOtherProposals = useMemo(
    () => (canManageAllProposals ? proposals.filter((proposal) => !isInProposalChain(proposal, currentUser.id)) : []),
    [canManageAllProposals, proposals, currentUser.id],
  );
  const selectedProposal = proposals.find((proposal) => proposal.id === selectedProposalId) ?? null;
  // Changes with every step in its history, whoever made it.
  const selectedProposalStep = selectedProposal
    ? `${selectedProposal.version}-${selectedProposal.status}-${selectedProposal.currentStep}`
    : null;
  useRecordOpened("open-proposal", selectedProposal?.id ?? null);
  const canPropose = getProposalApproverIds(teamMembers, currentBusiness.id, currentUser.id).length > 0;

  useEffect(() => {
    if (selectedProposalId && selectedProposalStep) {
      void loadProposalEvents(selectedProposalId);
    }
  }, [selectedProposalId, selectedProposalStep, loadProposalEvents]);

  function getPersonName(personId: string): string {
    return teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone";
  }

  function getTeamMemberIdsInBusiness(): string[] {
    return teamMembers.filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id)).map((teamMember) => teamMember.id);
  }

  /** People on the current person's own team: themselves and everyone who reports up to them. */
  function getOwnTeamIds(): string[] {
    return teamMembers
      .filter(
        (teamMember) =>
          teamMember.businessIds.includes(currentBusiness.id) &&
          (teamMember.id === currentUser.id ||
            getProposalApproverIds(teamMembers, currentBusiness.id, teamMember.id).includes(currentUser.id)),
      )
      .map((teamMember) => teamMember.id);
  }

  /**
   * An approver with the Proposals permission may give the new card to anyone in the business. Others
   * assign it to themselves or anyone below them, like any card.
   */
  function getCardOwnerOptions() {
    if (canManageAllProposals) {
      return teamMembers.filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id));
    }
    return teamMembers.filter(
      (teamMember) =>
        teamMember.businessIds.includes(currentBusiness.id) &&
        (teamMember.id === currentUser.id ||
          getProposalApproverIds(teamMembers, currentBusiness.id, teamMember.id).includes(currentUser.id)),
    );
  }

  function closeDialog() {
    setOpenDialog(null);
    setProposalFormInitialValues(EMPTY_PROPOSAL_FORM_VALUES);
  }

  // Subtasks are for cards, not proposals, so only the card's own fields are taken.
  function handleApplyCardTemplateToProposal(cardTemplate: CardTemplate) {
    const { title, description, priority, estimatedTurnaround } = cardTemplate.fields;
    setProposalFormInitialValues({ ...EMPTY_PROPOSAL_FORM_VALUES, title, description, priority, estimatedTurnaround });
    setProposalFormKey((previousKey) => previousKey + 1);
  }

  /** Runs a save; on failure keeps the dialog open and explains why. */
  async function runProposalAction(saveAction: () => Promise<void>, failedAction: string, successMessage: string) {
    try {
      await saveAction();
      closeDialog();
      showSuccessToast(successMessage);
    } catch (saveError) {
      showRequestErrorToast(saveError, failedAction);
    }
  }

  async function handleSubmitNewProposal(formValues: ProposalFormValues) {
    await runProposalAction(() => propose(formValues), "send your proposal", "Proposal sent");
  }

  async function handleSubmitProposalEdit(proposal: Proposal, formValues: ProposalFormValues) {
    await runProposalAction(
      () => editProposal(proposal, formValues),
      "save your changes",
      `Saved. It goes back to ${getPersonName(proposal.approverIds[0])} to approve.`,
    );
  }

  async function handleSubmitApproval(proposal: Proposal, approvalValues: ProposalApprovalFormValues) {
    const isAddingCard = approvalValues.isAddedEarly || proposal.currentStep === proposal.approverIds.length - 1;
    const nextApproverName = approvalValues.isAdminOverride
      ? getPersonName(approvalValues.nextApproverId)
      : getPersonName(proposal.approverIds[proposal.currentStep + 1]);
    await runProposalAction(
      () => approveProposal(proposal, approvalValues),
      approvalValues.isAddedEarly ? "add this proposal to the board" : "approve this proposal",
      isAddingCard ? "Approved and added to the board" : `Approved. It goes to ${nextApproverName} next.`,
    );
  }

  async function handleSubmitApprovers(proposal: Proposal, approversValues: ProposalApproversFormValues) {
    await runProposalAction(
      () => changeProposalApprovers(proposal, approversValues),
      "change the approvers",
      approversValues.isBackToChain ? "Back to the chain of command" : "Approvers changed",
    );
  }

  function matchesProposalSearch(proposal: Proposal): boolean {
    return isProposalMatchingSearch(proposal, searchText);
  }

  function renderProposalList(listTitle: string, listedProposals: Proposal[], emptyMessage: string, tourTarget?: string) {
    return (
      <section data-tour={tourTarget} className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {listTitle} ({listedProposals.length})
        </h2>
        {listedProposals.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {listedProposals.map((proposal) => (
              <li key={proposal.id}>
                <button
                  type="button"
                  onClick={() => setSelectedProposalId(proposal.id)}
                  aria-current={proposal.id === selectedProposalId ? "true" : undefined}
                  className={cn(
                    "flex w-full flex-col gap-0.5 rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                    proposal.id === selectedProposalId && "border-primary bg-muted",
                    !isProposalOpen(proposal) && "text-muted-foreground",
                  )}
                >
                  <ProposalListItemText proposal={proposal} getPersonName={getPersonName} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  function renderDialogBody(dialog: ProposalDialog) {
    switch (dialog.kind) {
      case "propose":
        return (
          <>
            <KanbanCardTemplateMenu onApplyCardTemplate={handleApplyCardTemplateToProposal} />
            <ProposalForm
              key={proposalFormKey}
              mode="propose"
              initialValues={proposalFormInitialValues}
              isNoteRequired={false}
              submitLabel="Send proposal"
              onSubmit={handleSubmitNewProposal}
              onCancel={closeDialog}
            />
          </>
        );
      case "edit":
        return (
          <ProposalForm
            mode="edit"
            initialValues={{ ...dialog.proposal, note: "" }}
            isNoteRequired={dialog.proposal.proposedById !== currentUser.id}
            submitLabel={getAdminCopyForDialog(dialog)?.submitLabel ?? "Save changes"}
            onSubmit={(formValues) => handleSubmitProposalEdit(dialog.proposal, formValues)}
            onCancel={closeDialog}
          />
        );
      case "approve": {
        const permissions = getProposalPermissions(dialog.proposal, currentUser.id, currentUser.role, canManageAllProposals);
        const skippedApproverNames = getSkippedApproverIds(dialog.proposal).map(getPersonName);
        // An admin on someone else's turn picks the next manager from the ones after this step.
        const overrideNextApprovers = permissions.isAdminOverride
          ? dialog.proposal.approverIds
              .slice(dialog.proposal.currentStep + 1)
              .map((approverId) => teamMembers.find((teamMember) => teamMember.id === approverId))
              .filter((teamMember): teamMember is TeamMember => teamMember !== undefined)
          : null;
        return (
          <ProposalApprovalForm
            isFinalApproval={permissions.isFinalApproval}
            canAddEarly={permissions.canAddEarly}
            nextApproverName={skippedApproverNames[0] ?? ""}
            skippedApproverNames={skippedApproverNames}
            initialValues={{
              note: "",
              ownerId: dialog.proposal.proposedById,
              isAddedEarly: false,
              isAdminOverride: permissions.isAdminOverride,
              nextApproverId: overrideNextApprovers?.[0]?.id ?? "",
            }}
            ownerOptions={getCardOwnerOptions()}
            isOwnerAnyone={canManageAllProposals}
            overrideNextApprovers={overrideNextApprovers}
            onSubmit={(approvalValues) => handleSubmitApproval(dialog.proposal, approvalValues)}
            onCancel={closeDialog}
          />
        );
      }
      case "change-approvers":
        return (
          <ProposalApproversForm
            initialApproverIds={dialog.proposal.approverIds}
            candidates={teamMembers.filter(
              (teamMember) =>
                getTeamMemberIdsInBusiness().includes(teamMember.id) && teamMember.id !== dialog.proposal.proposedById,
            )}
            ownTeamIds={getOwnTeamIds()}
            canGoBackToChain={dialog.proposal.approversAssignedById !== null}
            onSubmit={(approversValues) => handleSubmitApprovers(dialog.proposal, approversValues)}
            onCancel={closeDialog}
          />
        );
      case "request-changes":
        return (
          <ProposalNoteForm
            noteLabel="What should change?"
            notePlaceholder="Give IT more time; push the due date into January."
            isNoteRequired
            submitLabel={getAdminCopyForDialog(dialog)?.submitLabel ?? "Ask for changes"}
            onSubmit={(note) =>
              runProposalAction(
                () => requestProposalChanges(dialog.proposal, note),
                "ask for changes",
                `Sent back to ${getPersonName(dialog.proposal.proposedById)}`,
              )
            }
            onCancel={closeDialog}
          />
        );
      case "decline":
        return (
          <ProposalNoteForm
            noteLabel="Why is it declined?"
            notePlaceholder="Not this quarter; we're focused on the migration."
            isNoteRequired
            isDestructive
            submitLabel={getAdminCopyForDialog(dialog)?.submitLabel ?? "Decline"}
            onSubmit={(note) =>
              runProposalAction(() => declineProposal(dialog.proposal, note), "decline this proposal", "Proposal declined")
            }
            onCancel={closeDialog}
          />
        );
      case "withdraw":
        return (
          <ProposalNoteForm
            noteLabel="Why are you withdrawing it?"
            notePlaceholder="Not needed any more."
            isNoteRequired={false}
            isDestructive
            submitLabel={getAdminCopyForDialog(dialog)?.submitLabel ?? "Withdraw"}
            onSubmit={(note) =>
              runProposalAction(() => withdrawProposal(dialog.proposal, note), "withdraw this proposal", "Proposal withdrawn")
            }
            onCancel={closeDialog}
          />
        );
    }
  }

  function getAdminCopyForDialog(dialog: ProposalDialog) {
    return dialog.kind === "propose" || dialog.kind === "change-approvers"
      ? null
      : getProposalAdminCopy(dialog.kind, dialog.proposal, currentUser.id, canManageAllProposals, getPersonName);
  }

  function getDialogDescription(dialog: ProposalDialog): string {
    const adminCopy = getAdminCopyForDialog(dialog);
    if (adminCopy) {
      return adminCopy.description;
    }
    switch (dialog.kind) {
      case "propose":
        return "It goes to your manager first, then up the chain. It becomes a card when the top approves it.";
      case "edit":
        return "Any change clears the approvals so far and starts again from the first approver.";
      case "approve":
        if (dialog.proposal.currentStep === dialog.proposal.approverIds.length - 1) {
          return `You're the last approver, so this adds "${dialog.proposal.title}" to the board.`;
        }
        return getProposalPermissions(dialog.proposal, currentUser.id, currentUser.role, canManageAllProposals).canAddEarly
          ? `Choose what happens to "${dialog.proposal.title}".`
          : `It goes to ${getPersonName(dialog.proposal.approverIds[dialog.proposal.currentStep + 1])} next.`;
      case "change-approvers":
        return "Choose who approves, in order. Anyone in this business can be added. The last approver adds the card to the board.";
      case "request-changes":
        return `${getPersonName(dialog.proposal.proposedById)} sees your note and can update it. You can also edit it yourself.`;
      case "decline":
        return "A declined proposal is closed for good. Its history stays.";
      case "withdraw":
        return "A withdrawn proposal is closed for good. Its history stays.";
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <PageTour page="proposals" />
      <Suspense fallback={null}>
        <ProposalOpenFromUrl
          proposals={proposals}
          isLoading={isLoading}
          onReloadProposals={reloadProposals}
          onOpenProposal={setSelectedProposalId}
        />
      </Suspense>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="flex items-center gap-2 text-xl font-semibold">
              <Lightbulb aria-hidden className="size-5" />
              Proposals
            </h1>
            <PageTourButton page="proposals" />
          </div>
          <p className="text-sm text-muted-foreground">
            Suggest work for {currentBusiness.shortName}. It goes up your reporting chain and becomes a card once approved.
          </p>
        </div>
        {canPropose && (
          <Button data-tour="proposals-propose" onClick={() => setOpenDialog({ kind: "propose" })}>
            <Plus aria-hidden />
            Propose work
          </Button>
        )}
      </header>

      {isLoading ? (
        <p data-tour-loading className="text-sm text-muted-foreground">Loading proposals…</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="flex flex-col gap-6">
            <div data-tour="proposals-search" className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search ticket or title, e.g. NWT-42"
                aria-label="Search proposals by ticket number or title"
                className="pl-8"
              />
            </div>
            {renderProposalList("Waiting for you", waitingForYou.filter(matchesProposalSearch), "Nothing needs your approval.", "proposals-waiting")}
            {renderProposalList("Your proposals", yourProposals.filter(matchesProposalSearch), canPropose ? "You haven't proposed anything yet." : "You're at the top of the chain, so you add cards to the board directly.", "proposals-yours")}
            {renderProposalList("From your team", yourTeamsProposals.filter(matchesProposalSearch), "Nothing else from your team.")}
            {canManageAllProposals && (
              <AdminProposalList
                proposals={adminOtherProposals}
                teamMembers={teamMembers}
                searchText={searchText}
                selectedProposalId={selectedProposalId}
                onSelectProposal={setSelectedProposalId}
              />
            )}
          </div>
          {selectedProposal ? (
            <>
              {!isInProposalChain(selectedProposal, currentUser.id) && (
                <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                  View only: you&apos;re not in this proposal&apos;s approval chain, so you can read it but not change it.
                </p>
              )}
              <ProposalDetails
              proposal={selectedProposal}
              events={eventsByProposalId[selectedProposal.id]}
              teamMembers={teamMembers}
              permissions={getProposalPermissions(selectedProposal, currentUser.id, currentUser.role, canManageAllProposals)}
              onOpenDialog={setOpenDialog}
              />
            </>
          ) : (
            <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
              Pick a proposal to see its details, approvals and history.
            </p>
          )}
        </div>
      )}

      <Dialog open={openDialog !== null} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <DialogContent className="sm:max-w-xl">
          {openDialog && (
            <>
              <DialogHeader>
                <DialogTitle>{getAdminCopyForDialog(openDialog)?.title ?? DIALOG_TITLES[openDialog.kind]}</DialogTitle>
                <DialogDescription>{getDialogDescription(openDialog)}</DialogDescription>
              </DialogHeader>
              {renderDialogBody(openDialog)}
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
