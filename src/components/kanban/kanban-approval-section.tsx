"use client";

import { Check, CornerUpLeft, Flag, Send } from "lucide-react";
import ApprovalSteps from "@/components/approval-steps";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import PersonName from "@/components/people/person-name";
import RelativeDate from "@/components/relative-date";
import RichNoteText from "@/components/rich-note-text";
import { useCurrentUser } from "@/components/current-user-provider";
import { getApprovalSteps } from "@/lib/kanban-review";
import { cn } from "@/lib/utils";
import type { KanbanApprovalSectionProps } from "@/types/kanban-review";

const END_CHIP_CLASS_NAME = "flex items-center gap-1.5 rounded-md border px-2 py-1";
const PASSED_CHIP_CLASS_NAME = "border-emerald-500/50 text-emerald-700 dark:text-emerald-400";

/** Where a card stands in its approval chain, and the rounds it was returned from. */
export default function KanbanApprovalSection({ task }: KanbanApprovalSectionProps) {
  const { auditLogEntries, mentionables } = useKanbanBoard();
  const { currentUser } = useCurrentUser();

  const taskEntries = auditLogEntries.filter((entry) => entry.taskId === task.id);
  const steps = getApprovalSteps(task, taskEntries);
  // History is newest first, so round 1 is the last returned entry.
  const returnedEntries = taskEntries.filter((entry) => entry.reviewMove === "returned");
  const currentStepIndex = steps.findIndex((step) => step.state === "current");
  const isSubmitted = task.status === "needs-review" || task.status === "done";
  const isDone = task.status === "done";

  if (steps.length === 0 && returnedEntries.length === 0 && !isDone) {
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
            {isSubmitted ? "Submitted" : "Submit"}
          </span>
        }
        trailing={
          <span className={cn(END_CHIP_CLASS_NAME, isDone ? PASSED_CHIP_CLASS_NAME : "text-muted-foreground")}>
            {isDone ? <Check aria-hidden className="size-4" /> : <Flag aria-hidden className="size-4" />}
            Done
          </span>
        }
      />
      {isDone && steps.length === 0 && (
        <p className="text-sm text-muted-foreground">No approvals are recorded in the loaded history.</p>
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
