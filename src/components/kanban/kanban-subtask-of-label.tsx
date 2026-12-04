"use client";

import { CornerDownRight } from "lucide-react";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import { findTaskById } from "@/lib/kanban";
import { cn } from "@/lib/utils";
import type { KanbanSubtaskOfLabelProps } from "@/types/kanban";

/** "Subtask of NWT-1", or just "Subtask" when the parent card isn't visible to this person. */
export default function KanbanSubtaskOfLabel({ parentTaskId, className }: KanbanSubtaskOfLabelProps) {
  const { tasksByStatus } = useKanbanBoard();

  const parentTask = findTaskById(tasksByStatus, parentTaskId);

  return (
    <span className={cn("flex items-center gap-1 text-muted-foreground", className)}>
      <CornerDownRight aria-hidden className="size-3 shrink-0" />
      <span className="tabular-nums">{parentTask ? `Subtask of ${parentTask.ticketLabel}` : "Subtask"}</span>
    </span>
  );
}
