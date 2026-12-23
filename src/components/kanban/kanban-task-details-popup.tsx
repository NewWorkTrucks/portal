"use client";

import { useState } from "react";
import KanbanDraftMenu from "@/components/kanban/kanban-draft-menu";
import KanbanTaskBreadcrumbs from "@/components/kanban/kanban-task-breadcrumbs";
import KanbanTaskDetailsBody from "@/components/kanban/kanban-task-details-body";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useTicketFocus } from "@/hooks/use-ticket-focus";
import type { KanbanTaskDetailsViewProps } from "@/types/kanban-task-details";

/** A large pop-up over the board. It closes with X or Esc; a click outside does nothing. */
export default function KanbanTaskDetailsPopup({ isOpen, onOpenChange, ...bodyProps }: KanbanTaskDetailsViewProps) {
  // Held here because the body unmounts on close. Per card, so another card starts with the short list again.
  const [taskIdWithAllAttachmentsShown, setTaskIdWithAllAttachmentsShown] = useState<string | null>(null);
  const { task, parentTask, onOpenTask } = bodyProps;
  const { popupRef, getFocusTargetAfterClose } = useTicketFocus(task?.id ?? null, isOpen);
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent
        ref={popupRef}
        finalFocus={getFocusTargetAfterClose}
        overlayClassName="bg-black/65"
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        {/* The content scrolls inside, so the X stays in place. isolate keeps the sticky header under the X. */}
        {/* Keyed by card, so opening the parent from the breadcrumb starts at the top. */}
        <div key={task?.id} className="isolate min-h-0 overflow-y-auto overscroll-contain">
          <KanbanTaskDetailsBody
            {...bodyProps}
            headerActions={bodyProps.task && <KanbanDraftMenu task={bodyProps.task} taskActions={bodyProps.taskActions} />}
            isTwoColumn
            headerStart={
              task && parentTask ? (
                <KanbanTaskBreadcrumbs task={task} parentTask={parentTask} onOpenTask={onOpenTask} />
              ) : undefined
            }
            taskIdWithAllAttachmentsShown={taskIdWithAllAttachmentsShown}
            onChangeTaskIdWithAllAttachmentsShown={setTaskIdWithAllAttachmentsShown}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
