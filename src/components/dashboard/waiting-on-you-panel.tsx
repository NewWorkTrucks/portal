"use client";

import { CircleCheck, CornerUpLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import DashboardLoadErrorPanel from "@/components/dashboard/dashboard-load-error";
import DashboardPanel from "@/components/dashboard/dashboard-panel";
import QuickApproveForm from "@/components/forms/quick-approve-form";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import KanbanStageTransitionDialog from "@/components/kanban/kanban-stage-transition-dialog";
import RelativeDate from "@/components/relative-date";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getTaskBoardHref } from "@/lib/dashboard";
import { getApproveLabel, getNextApproverName } from "@/lib/kanban-review";
import { getCardsWaitingOnUser, getQuickApprovalSummary } from "@/lib/quick-approve";
import type { KanbanStageTransition } from "@/types/kanban-stages";
import type { WaitingCard } from "@/types/quick-approve";

/** Cards waiting for your approval, to approve or return without opening each one. Hidden when there are none. */
export default function WaitingOnYouPanel() {
  const {
    tasksByStatus,
    auditLogEntries,
    teamMembers,
    mentionables,
    loadState,
    reloadBoard,
    getTaskPermissions,
    transitionTask,
    approveReviewStep,
  } = useKanbanBoard();
  const { currentUser } = useCurrentUser();

  const [approvingCard, setApprovingCard] = useState<WaitingCard | null>(null);
  const [returningCard, setReturningCard] = useState<WaitingCard | null>(null);

  const waitingCards = useMemo(
    () => getCardsWaitingOnUser(tasksByStatus["needs-review"], currentUser.name, auditLogEntries),
    [tasksByStatus, currentUser.name, auditLogEntries],
  );

  async function handleApprove(note: string) {
    if (!approvingCard) {
      return;
    }
    const { task } = approvingCard;
    // With more approvers after you, this passes the card on instead of finishing it.
    if (getNextApproverName(task, teamMembers)) {
      await approveReviewStep(task, task.reviewerName ?? currentUser.name, note || "Approved.");
    } else {
      await transitionTask(task.id, "needs-review", {
        status: "done",
        ...getQuickApprovalSummary(note),
        notes: "",
      });
    }
    setApprovingCard(null);
  }

  async function handleReturn(transition: KanbanStageTransition, files: File[]) {
    if (!returningCard) {
      return;
    }
    await transitionTask(returningCard.task.id, "needs-review", transition, files);
    setReturningCard(null);
  }

  if (loadState.status === "error") {
    return <DashboardLoadErrorPanel error={loadState.error} onRetry={reloadBoard} />;
  }
  if (waitingCards.length === 0) {
    return null;
  }

  return (
    <DashboardPanel title={`Waiting on you (${waitingCards.length})`} description="Cards that need your approval.">
      <ul className="flex flex-col divide-y">
        {waitingCards.map((waitingCard) => {
          const { task, waitingSince } = waitingCard;
          return (
            <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  {task.ownerName}
                  {task.reviewStandInName === currentUser.name && ` · for ${task.reviewerName}`}
                  {waitingSince && (
                    <>
                      {" · "}
                      <RelativeDate date={waitingSince} />
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={() => setApprovingCard(waitingCard)}>
                  <CircleCheck aria-hidden />
                  Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => setReturningCard(waitingCard)}>
                  <CornerUpLeft aria-hidden />
                  Return
                </Button>
                <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={getTaskBoardHref(task.id)} />}>
                  <ExternalLink aria-hidden />
                  Open
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={approvingCard !== null} onOpenChange={(isOpen) => !isOpen && setApprovingCard(null)}>
        <DialogContent className="sm:max-w-md">
          {approvingCard && (
            <>
              <DialogHeader>
                <DialogTitle>Approve “{approvingCard.task.title}”?</DialogTitle>
                <DialogDescription>
                  {getNextApproverName(approvingCard.task, teamMembers)
                    ? "It goes to the next approver."
                    : "It moves to Done. This can't be undone."}
                </DialogDescription>
              </DialogHeader>
              <QuickApproveForm
                submitLabel={getApproveLabel(approvingCard.task, teamMembers)}
                onSubmit={handleApprove}
                onCancel={() => setApprovingCard(null)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <KanbanStageTransitionDialog
        operation={
          returningCard && {
            kind: "move",
            task: returningCard.task,
            previousStatus: "needs-review",
            newStatus: "working-on-it",
            tasksBeforeMove: null,
          }
        }
        reviewerName={null}
        mentionables={mentionables}
        isOpen={returningCard !== null}
        onOpenChange={(isOpen) => !isOpen && setReturningCard(null)}
        canAttachFiles={returningCard !== null && getTaskPermissions(returningCard.task).canManageAttachments}
        onConfirmTransition={handleReturn}
        onConfirmDailyUpdate={() => undefined}
      />
    </DashboardPanel>
  );
}
