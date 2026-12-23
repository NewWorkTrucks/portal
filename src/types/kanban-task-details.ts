import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { KanbanTask, KanbanTaskActions } from "@/types/kanban";

type KanbanTaskDetailsContentProps = {
  task: KanbanTask | null;
  taskActions: KanbanTaskActions;
  /** The card this one is a subtask of. */
  parentTask: KanbanTask | null;
  subtasks: KanbanTask[];
  onOpenTask: (task: KanbanTask) => void;
  onClickAddSubtask: (parentTask: KanbanTask) => void;
};

/** The side panel (a drawer on phones) and the pop-up take the same props. */
export type KanbanTaskDetailsViewProps = KanbanTaskDetailsContentProps & {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export type KanbanTaskDetailsBodyProps = KanbanTaskDetailsContentProps & {
  /** Shown above the status line. */
  headerStart?: ReactNode;
  /** Shown at the end of the status line, beside the close button. */
  headerActions?: ReactNode;
  /** Description and updates on the left, details on the right, stacked when narrow. */
  isTwoColumn?: boolean;
  /** The card whose attachments are all shown, kept by the view so it survives closing. */
  taskIdWithAllAttachmentsShown: string | null;
  onChangeTaskIdWithAllAttachmentsShown: Dispatch<SetStateAction<string | null>>;
};

export type KanbanTaskBreadcrumbsProps = {
  /** The open subtask. */
  task: KanbanTask;
  parentTask: KanbanTask;
  onOpenTask: (task: KanbanTask) => void;
};
