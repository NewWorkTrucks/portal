"use client";

import { MoreHorizontal } from "lucide-react";
import type { MouseEvent } from "react";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/user-avatar";
import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { KANBAN_PRIORITY_BADGE_CLASS_NAMES } from "@/constants/kanban-task-priorities";
import { cn } from "@/lib/utils";
import type { KanbanTask, KanbanTaskMenuProps } from "@/types/kanban";

/** The pieces a list row and a subtask row both show. */
export function KanbanListStage({ task }: { task: KanbanTask }) {
  const taskColumn = KANBAN_COLUMNS.find((column) => column.status === task.status);

  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", taskColumn?.accentClassName)} />
      {taskColumn?.title}
    </span>
  );
}

export function KanbanListOwner({ task }: { task: KanbanTask }) {
  return (
    <span className="flex items-center gap-1.5">
      <UserAvatar name={task.ownerName} />
      {task.ownerName}
    </span>
  );
}

export function KanbanListPriority({ task }: { task: KanbanTask }) {
  return (
    <span
      className={cn(
        "rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
        KANBAN_PRIORITY_BADGE_CLASS_NAMES[task.priority],
      )}
    >
      {task.priority}
    </span>
  );
}

export function KanbanListActionsButton({ task, taskActions }: KanbanTaskMenuProps) {
  function handleClickActions(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    taskActions.onOpenCardActions(task);
  }

  return (
    <HintTooltip label="More actions" side="left">
      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`} onClick={handleClickActions}>
        <MoreHorizontal aria-hidden />
      </Button>
    </HintTooltip>
  );
}
