import { ArrowRight, Ban, Check, Clock, ExternalLink, MessageSquareWarning, PencilLine, SkipForward, Undo2, UsersRound } from "lucide-react";
import Link from "next/link";
import RelativeDate from "@/components/relative-date";
import PersonName from "@/components/people/person-name";
import ProposalHistory from "@/components/proposals/proposal-history";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import UserAvatar from "@/components/user-avatar";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { PROPOSAL_STATUS_LABELS } from "@/constants/proposals";
import { formatEstimatedTurnaround } from "@/lib/kanban";
import { getNextActionPersonId } from "@/lib/proposals";
import { cn } from "@/lib/utils";
import type { ProposalDetailsProps } from "@/types/proposal";

/** One proposal: its fields, where it is in the approval chain, what you can do, and its history. */
export default function ProposalDetails({ proposal, events, teamMembers, permissions, onOpenDialog }: ProposalDetailsProps) {
  function getPersonName(personId: string): string {
    return teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone";
  }

  // Managers an admin moved past on this version of the proposal.
  const skippedApproverIds = (events ?? [])
    .filter((proposalEvent) => proposalEvent.version === proposal.version && proposalEvent.action === "approved")
    .flatMap((proposalEvent) => proposalEvent.details.skippedApproverIds ?? []);

  function getApproverState(approverIndex: number): "approved" | "current" | "later" | "skipped" {
    // A proposal added early stops at the approver who added it.
    if (proposal.status === "approved") {
      return approverIndex <= proposal.currentStep ? "approved" : "skipped";
    }
    if (approverIndex < proposal.currentStep) {
      return skippedApproverIds.includes(proposal.approverIds[approverIndex]) ? "skipped" : "approved";
    }
    return approverIndex === proposal.currentStep && proposal.status === "pending" ? "current" : "later";
  }

  const nextActionPersonId = getNextActionPersonId(proposal);

  const priorityLabel =
    KANBAN_TASK_PRIORITY_OPTIONS.find((priorityOption) => priorityOption.value === proposal.priority)?.label ??
    proposal.priority;
  const hasActions =
    permissions.canApprove ||
    permissions.canRequestChanges ||
    permissions.canEdit ||
    permissions.canDecline ||
    permissions.canWithdraw ||
    permissions.canChangeApprovers;

  return (
    <article className="flex flex-col gap-5 rounded-lg border bg-card p-4">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-semibold">
            <span className="mr-2 font-mono text-sm font-normal text-muted-foreground">{proposal.ticketLabel}</span>
            {proposal.title}
          </h2>
          <Badge variant={proposal.status === "declined" ? "destructive" : "secondary"}>
            {PROPOSAL_STATUS_LABELS[proposal.status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Proposed by {getPersonName(proposal.proposedById)} · version {proposal.version}
        </p>
        {nextActionPersonId && (
          <p className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2 text-sm">
            <UserAvatar name={getPersonName(nextActionPersonId)} className="size-5" />
            <span>
              <span className="font-medium">Next: {getPersonName(nextActionPersonId)}</span>{" "}
              {proposal.status === "changes-requested" ? "to update it" : "to approve"}
            </span>
          </p>
        )}
      </header>

      <section aria-label="Approval chain" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="flex items-center gap-1.5 rounded-md border px-2 py-1">
          <UserAvatar name={getPersonName(proposal.proposedById)} className="size-5" />
          <PersonName name={getPersonName(proposal.proposedById)} personId={proposal.proposedById} />
        </span>
        {proposal.approverIds.map((approverId, approverIndex) => {
          const approverState = getApproverState(approverIndex);
          return (
            <span key={approverId} className="flex items-center gap-2">
              <ArrowRight aria-hidden className="size-4 text-muted-foreground" />
              <span
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2 py-1",
                  approverState === "approved" && "border-emerald-500/50 text-emerald-700 dark:text-emerald-400",
                  approverState === "current" && "border-amber-500/60",
                  approverState === "later" && "text-muted-foreground",
                  approverState === "skipped" && "border-dashed text-muted-foreground",
                )}
              >
                {approverState === "approved" && <Check aria-hidden className="size-4" />}
                {approverState === "skipped" && <SkipForward aria-hidden className="size-4" />}
                {(approverState === "current" || approverState === "later") && <Clock aria-hidden className="size-4" />}
                <PersonName name={getPersonName(approverId)} personId={approverId} />
                {approverState === "skipped" ? (
                  <span>· skipped</span>
                ) : (
                  <span className="sr-only">
                    {approverState === "approved" ? "approved" : approverState === "current" ? "to approve now" : "approves later"}
                  </span>
                )}
              </span>
            </span>
          );
        })}
      </section>
      {proposal.approversAssignedById && (
        <p className="text-sm text-muted-foreground">
          {getPersonName(proposal.approversAssignedById)} chose these approvers instead of the usual chain of command.
        </p>
      )}
      {proposal.status === "changes-requested" && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Changes were asked for. Saving an edit sends it back to {getPersonName(proposal.approverIds[0])} to approve again.
        </p>
      )}

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Priority</dt>
          <dd>{priorityLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Due date</dt>
          <dd>{proposal.dueDate ? <RelativeDate date={proposal.dueDate} isFocusable /> : "None"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Turnaround</dt>
          <dd>{proposal.estimatedTurnaround ? formatEstimatedTurnaround(proposal.estimatedTurnaround) : "None"}</dd>
        </div>
        {proposal.description && (
          <div className="sm:col-span-3">
            <dt className="text-muted-foreground">Description</dt>
            <dd className="whitespace-pre-wrap">{proposal.description}</dd>
          </div>
        )}
      </dl>

      {(hasActions || proposal.taskId) && (
        <div className="flex flex-wrap gap-2">
          {permissions.canApprove && (
            <Button onClick={() => onOpenDialog({ kind: "approve", proposal })}>
              <Check aria-hidden />
              {permissions.isFinalApproval ? "Approve and add to board" : "Approve"}
            </Button>
          )}
          {permissions.canRequestChanges && (
            <Button variant="outline" onClick={() => onOpenDialog({ kind: "request-changes", proposal })}>
              <MessageSquareWarning aria-hidden />
              Ask for changes
            </Button>
          )}
          {permissions.canEdit && (
            <Button variant="outline" onClick={() => onOpenDialog({ kind: "edit", proposal })}>
              <PencilLine aria-hidden />
              Edit
            </Button>
          )}
          {permissions.canDecline && (
            <Button variant="outline" onClick={() => onOpenDialog({ kind: "decline", proposal })}>
              <Ban aria-hidden />
              Decline
            </Button>
          )}
          {permissions.canChangeApprovers && (
            <Button variant="outline" onClick={() => onOpenDialog({ kind: "change-approvers", proposal })}>
              <UsersRound aria-hidden />
              Change approvers
            </Button>
          )}
          {permissions.canWithdraw && (
            <Button variant="outline" onClick={() => onOpenDialog({ kind: "withdraw", proposal })}>
              <Undo2 aria-hidden />
              Withdraw
            </Button>
          )}
          {proposal.taskId && (
            <Link href={`/kanban?task=${proposal.taskId}`} className={buttonVariants({ variant: "outline" })}>
              <ExternalLink aria-hidden />
              Open the card
            </Link>
          )}
        </div>
      )}

      <section aria-label="History" className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">History</h3>
        <ProposalHistory events={events} teamMembers={teamMembers} />
      </section>
    </article>
  );
}
