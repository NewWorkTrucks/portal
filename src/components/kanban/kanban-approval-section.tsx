"use client";

import { Check, CornerUpLeft, Flag, Send, UsersRound } from "lucide-react";
import { useState } from "react";
import ApprovalSteps from "@/components/approval-steps";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import ReviewApproversDialog from "@/components/kanban/review-approvers-dialog";
import PersonName from "@/components/people/person-name";
import RelativeDate from "@/components/relative-date";
import RichNoteText from "@/components/rich-note-text";
import { Button } from "@/components/ui/button";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { getTaskReviewerName } from "@/lib/kanban-permissions";
import { getApprovalSteps } from "@/lib/kanban-review";
import { cn } from "@/lib/utils";
import type { KanbanApprovalSectionProps, ReviewApproversFormValues } from "@/types/kanban-review";

const END_CHIP_CLASS_NAME = "flex items-center gap-1.5 rounded-md border px-2 py-1";
const PASSED_CHIP_CLASS_NAME = "border-emerald-500/50 text-emerald-700 dark:text-emerald-400";

/** Where a card stands in its approval chain, and the rounds it was returned from. */
export default function KanbanApprovalSection({ task }: KanbanApprovalSectionProps) {
  const { auditLogEntries, mentionables, teamMembers, setTaskReviewApprovers } = useKanbanBoard();
  const { currentUser, currentBusiness } = useKanbanIdentity();

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const taskEntries = auditLogEntries.filter((entry) => entry.taskId === task.id);
  const steps = getApprovalSteps(task, taskEntries);
  // History is newest first, so round 1 is the last returned entry.
  const returnedEntries = taskEntries.filter((entry) => entry.reviewMove === "returned");
  const currentStepIndex = steps.findIndex((step) => step.state === "current");
  const isDone = task.status === "done";
  // A Done card only counts as submitted when its history shows who approved it.
  const isSubmitted = task.status === "needs-review" || (isDone && steps.length > 0);

  const canChangeApprovers =
    currentUser.role === "admin" && task.businessId === currentBusiness.id && !isDone;
  const usualReviewerName = getTaskReviewerName(task, teamMembers);
  const candidates = teamMembers.filter(
    (teamMember) =>
      teamMember.businessIds.includes(task.businessId) &&
      teamMember.name !== task.ownerName &&
      teamMember.name !== usualReviewerName,
  );
  const extraApproverIds = (task.reviewStepNames ?? []).flatMap(
    (name) => candidates.find((candidate) => candidate.name === name)?.id ?? [],
  );

  async function handleSaveApprovers({ approverIds, note }: ReviewApproversFormValues) {
    const approverNames =
      approverIds?.flatMap((approverId) => candidates.find((candidate) => candidate.id === approverId)?.name ?? []) ?? null;
    // A refused save shows its own message; the dialog stays open so nothing typed is lost.
    if (await setTaskReviewApprovers(task, approverNames, note)) {
      setIsDialogOpen(false);
    }
  }

  if (steps.length === 0 && returnedEntries.length === 0 && !isDone && !canChangeApprovers) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">
        Approval{currentStepIndex === -1 ? "" : ` · step ${currentStepIndex + 1} of ${steps.length}`}
      </h3>
      <ApprovalSteps
        label="Approval chain"
        steps={steps}
        leading={
          <span className={cn(END_CHIP_CLASS_NAME, isSubmitted ? PASSED_CHIP_CLASS_NAME : "text-muted-foreground")}>
            {isSubmitted ? <Check aria-hidden className="size-4" /> : <Send aria-hidden className="size-4" />}
            {isSubmitted ? "Submitted" : isDone ? "Not reviewed" : "Submit"}
          </span>
        }
        trailing={
          <span className={cn(END_CHIP_CLASS_NAME, isDone ? PASSED_CHIP_CLASS_NAME : "text-muted-foreground")}>
            {isDone ? <Check aria-hidden className="size-4" /> : <Flag aria-hidden className="size-4" />}
            Done
          </span>
        }
      />
      {canChangeApprovers && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => setIsDialogOpen(true)}>
          <UsersRound aria-hidden />
          Change approvers
        </Button>
      )}
      <ReviewApproversDialog
        title="Change approvers"
        description={`Who approves “${task.title}” after the usual reviewer. Approvals already given are kept.`}
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initialValues={{ approverIds: extraApproverIds, note: "" }}
        candidates={candidates}
        usualReviewerName={usualReviewerName}
        isNoteRequired
        canUseDefault={task.reviewApproverNames !== undefined}
        onSubmit={handleSaveApprovers}
      />
      {isDone && steps.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Closed without a recorded approval. Very old history isn&rsquo;t loaded.
        </p>
      )}
      {returnedEntries.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {returnedEntries.map((entry, entryIndex) => (
            <li key={entry.id} className="rounded-md border px-2.5 py-1.5 text-sm">
              <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <CornerUpLeft aria-hidden className="size-4" />
                Round {returnedEntries.length - entryIndex} · returned by
                <PersonName name={entry.actorName} />
                <RelativeDate date={entry.occurredAt} />
              </p>
              <RichNoteText note={entry.note} mentionables={mentionables} currentUserName={currentUser.name} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
