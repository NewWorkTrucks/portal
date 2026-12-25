"use client";

import { BellRing, ClockAlert, CornerUpLeft } from "lucide-react";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { toPlainNoteText } from "@/lib/rich-note";
import type { KanbanTaskFlagsProps } from "@/types/kanban";

/** What needs someone's attention on a card, shown on the board and in the list view. */
export default function KanbanTaskFlags({ task }: KanbanTaskFlagsProps) {
  const { currentUser } = useKanbanIdentity();

  return (
    <>
      {task.status === "working-on-it" && task.dailyUpdateMissedOn && (
        <p className="flex w-fit items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
          <ClockAlert aria-hidden className="size-3" />
          Update missed
        </p>
      )}

      {task.status === "needs-review" &&
        (task.reviewerName === currentUser.name || task.reviewStandInName === currentUser.name) && (
        <p className="flex w-fit items-center gap-1 rounded-md bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-900 dark:bg-red-500/20 dark:text-red-300">
          <BellRing aria-hidden className="size-3" />
          Needs your review
        </p>
      )}

      {task.status === "working-on-it" && task.revisionNotes && (
        <p className="flex gap-1.5 rounded-md bg-amber-100 px-2 py-1.5 text-xs text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
          <CornerUpLeft aria-hidden className="mt-0.5 size-3 shrink-0" />
          <span className="line-clamp-2">
            <strong className="font-semibold">Returned for revisions:</strong>{" "}
            {toPlainNoteText(task.revisionNotes)}
          </span>
        </p>
      )}
    </>
  );
}
