"use client";

import RelativeDate from "@/components/relative-date";
import KanbanTaskContextMenuContent from "@/components/kanban/kanban-task-context-menu-content";
import KanbanTaskFlags from "@/components/kanban/kanban-task-flags";
import {
  KanbanListActionsButton,
  KanbanListOwner,
  KanbanListPriority,
  KanbanListStage,
} from "@/components/kanban/kanban-task-list-cells";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import type { KanbanTaskListSubtasksProps, KanbanTaskMenuProps } from "@/types/kanban";

const SUBTASK_HEADINGS = ["Ticket", "Subtask", "Priority", "Stage", "Owner", "Due", "Actions"];

function KanbanSubtaskListRow({ task, taskActions }: KanbanTaskMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={<tr />}
        className="cursor-pointer transition-colors hover:bg-muted/50"
        onClick={() => taskActions.onOpenDetails(task)}
      >
        <td className="w-20 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">
          {task.ticketLabel}
        </td>
        <td className="px-3 py-1.5">
          <div className="flex flex-col items-start gap-1">
            {/* The row handles the click, so keyboard users get the same action from this button. */}
            <button type="button" className="rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="line-clamp-2">{task.title}</span>
            </button>
            <KanbanTaskFlags task={task} />
          </div>
        </td>
        <td className="w-20 px-3 py-1.5">
          <KanbanListPriority task={task} />
        </td>
        <td className="w-36 px-3 py-1.5 whitespace-nowrap">
          <KanbanListStage task={task} />
        </td>
        <td className="w-28 px-3 py-1.5 whitespace-nowrap">
          <KanbanListOwner task={task} />
        </td>
        <td className="w-28 px-3 py-1.5 whitespace-nowrap text-muted-foreground">
          {task.dueDate ? <RelativeDate date={task.dueDate} /> : "None"}
        </td>
        <td className="w-10 px-1 py-1 text-right">
          <KanbanListActionsButton task={task} taskActions={taskActions} />
        </td>
      </ContextMenuTrigger>
      <KanbanTaskContextMenuContent task={task} taskActions={taskActions} />
    </ContextMenu>
  );
}

/** A parent's subtasks in their own box under it, starting at the Task column. */
export default function KanbanTaskListSubtasks({ parentTask, subtasks, columnSpan, taskActions }: KanbanTaskListSubtasksProps) {
  return (
    <tr>
      <td />
      <td colSpan={columnSpan} className="pr-3 pb-3">
        <div className="max-w-4xl overflow-hidden rounded-md border bg-muted/60">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Subtasks of {parentTask.title}</caption>
            <thead className="sr-only">
              <tr>
                {SUBTASK_HEADINGS.map((subtaskHeading) => (
                  <th key={subtaskHeading} scope="col">
                    {subtaskHeading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {subtasks.map((subtask) => (
                <KanbanSubtaskListRow key={subtask.id} task={subtask} taskActions={taskActions} />
              ))}
            </tbody>
          </table>
        </div>
      </td>
    </tr>
  );
}
